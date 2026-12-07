import zipfile
import xml.etree.ElementTree as ET
import io
import logging
import re

logger = logging.getLogger("textura.parser")

MAX_UNCOMPRESSED_XML_BYTES = 20 * 1024 * 1024  # 20 MB cap against zip bombs
MAX_PDF_PAGES = 500
MAX_EXTRACTED_CHARS = 2_000_000
_FORBIDDEN_XML_DTD_RE = re.compile(rb"<!\s*(?:DOCTYPE|ENTITY)\b", re.IGNORECASE)


class ParserService:
    @staticmethod
    def parse_docx(file_bytes: bytes) -> str:
        """
        Parses a .docx file and extracts plain text from its XML representation.
        Guards against zip bombs and XML DTD/entity expansion attacks.
        """
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as docx:
                try:
                    info = docx.getinfo("word/document.xml")
                except KeyError:
                    raise ValueError("Missing word/document.xml in Word Document (.docx).")

                if info.file_size > MAX_UNCOMPRESSED_XML_BYTES:
                    raise ValueError("Word Document (.docx) exceeds maximum safe uncompressed size.")

                # Read with a hard byte bound in case ZIP header file_size is spoofed
                with docx.open(info, "r") as xml_stream:
                    xml_content = xml_stream.read(MAX_UNCOMPRESSED_XML_BYTES + 1)

                if len(xml_content) > MAX_UNCOMPRESSED_XML_BYTES:
                    raise ValueError("Word Document (.docx) exceeds maximum safe uncompressed size.")

                # OOXML forbids DTD declarations; reject to prevent entity expansion / XXE
                if _FORBIDDEN_XML_DTD_RE.search(xml_content):
                    raise ValueError("Word Document (.docx) contains forbidden XML DTD/ENTITY declarations.")

                root = ET.fromstring(xml_content)

                text_elements = []
                total_chars = 0
                wp_ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

                for paragraph in root.iter(f"{wp_ns}p"):
                    para_text = []
                    for text in paragraph.iter(f"{wp_ns}t"):
                        if text.text:
                            para_text.append(text.text)
                    line = "".join(para_text)
                    total_chars += len(line) + 1
                    if total_chars > MAX_EXTRACTED_CHARS:
                        raise ValueError("Extracted document text exceeds maximum allowed length.")
                    text_elements.append(line)

                return "\n".join(text_elements)
        except ValueError:
            raise
        except Exception as e:
            logger.error("Error parsing DOCX file: %s", e)
            raise ValueError("Failed to parse Word Document (.docx).")

    @staticmethod
    def parse_pdf(file_bytes: bytes) -> str:
        """
        Parses a .pdf file and extracts text page by page using pypdf.
        """
        try:
            import pypdf
        except ImportError:
            raise ImportError("PDF parsing library 'pypdf' is not installed.")

        try:
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            if len(reader.pages) > MAX_PDF_PAGES:
                raise ValueError(f"PDF exceeds maximum allowed page count ({MAX_PDF_PAGES}).")

            text_pages = []
            total_chars = 0
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    total_chars += len(page_text)
                    if total_chars > MAX_EXTRACTED_CHARS:
                        raise ValueError("Extracted PDF text exceeds maximum allowed length.")
                    text_pages.append(page_text)

            if not text_pages:
                raise ValueError("The PDF file appears to have no extractable text.")

            return "\n\n--- Page Break ---\n\n".join(text_pages)
        except ValueError:
            raise
        except Exception as e:
            logger.error("Error parsing PDF file: %s", e)
            raise ValueError("Failed to parse PDF file.")

    @staticmethod
    def extract_text(file_bytes: bytes, filename: str) -> str:
        """
        Extracts plain text from the uploaded file based on its extension.
        """
        lower_name = (filename or "").lower()
        if lower_name.endswith(".docx"):
            return ParserService.parse_docx(file_bytes)
        elif lower_name.endswith(".pdf"):
            return ParserService.parse_pdf(file_bytes)
        elif lower_name.endswith((".txt", ".html", ".css", ".js", ".json", ".xml", ".csv", ".md", ".yaml", ".yml", ".ts", ".tsx", ".jsx")):
            try:
                return file_bytes.decode("utf-8", errors="replace")
            except Exception:
                raise ValueError("Failed to decode text file as UTF-8.")
        else:
            try:
                return file_bytes.decode("utf-8")
            except Exception:
                raise ValueError("Unsupported or unreadable binary file format. Only PDF, Word, and text-based files are supported.")
