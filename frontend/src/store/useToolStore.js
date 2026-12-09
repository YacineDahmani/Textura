import { create } from 'zustand';
import { TOOL_BY_ID } from '../lib/toolsRegistry';

const SESSION_STORAGE_KEY = 'textura-session-v1';
const EPHEMERAL_TOOLS = new Set(['password-generator', 'jwt-inspector', 'id-generator']);

const initialToolsState = {
  'case-converter': {
    input: '',
    output: '',
    options: { activeCase: 'uppercase' },
    history: [],
  },
  'text-cleaner': {
    input: '',
    output: '',
    options: {
      trim: true,
      removeBlankLines: false,
      deduplicateLines: false,
      collapseSpaces: false,
      stripHtml: false,
      normalizeUnicode: false,
      removeArabicDiacritics: false,
      removeArabicTatweel: false,
      removeAccents: false,
      simplifiedToTraditional: false,
      traditionalToSimplified: false,
    },
    history: [],
  },
  'text-stats': {
    input: '',
    output: '',
    options: {},
    history: [],
  },
  'json-formatter': {
    input: '',
    output: '',
    options: {
      formatType: 'pretty-2',
      sortKeys: false,
    },
    history: [],
  },
  'diff-viewer': {
    input: '',
    inputB: '',
    output: '',
    options: {
      diffType: 'line',
    },
    history: [],
  },
  'regex-tester': {
    input: '',
    pattern: '',
    replacePattern: '',
    flags: { g: true, i: true, m: false },
    output: '',
    options: {
      mode: 'test',
    },
    history: [],
  },
  'base64': {
    input: '',
    output: '',
    options: {
      mode: 'encode',
      urlSafe: false,
    },
    history: [],
  },
  'url-encoder': {
    input: '',
    output: '',
    options: {
      mode: 'encode',
      fullUrl: false,
    },
    history: [],
  },
  'hash-generator': {
    input: '',
    output: '',
    options: {},
    history: [],
  },
  'minifier': {
    input: '',
    output: '',
    options: {
      mode: 'html',
      stripComments: true,
      collapseWhitespace: true,
      minifyEmbedded: true,
      removeLastSemicolon: false,
      collapseSpaces: true,
    },
    history: [],
  },
  'markdown-tool': {
    input: `# Release Notes\n\n## Summary\n1. Fixed fenced code blocks containing \`*asterisks*\` and \`_underscores_\`.\n2. Added ordered list rendering.\n\n| Module | Status |\n| :--- | :--- |\n| Parser | Ready |\n| Export | Ready |\n\n\`\`\`js\nconst total = count * 2;\nconsole.log(total);\n\`\`\``,
    output: '',
    options: {
      mode: 'preview',
    },
    history: [],
  },
  'xml-yaml-formatter': {
    input: `<service name="api-gateway">\n  <timeout unit="ms">5000</timeout>\n  <retries>3</retries>\n</service>`,
    output: '',
    options: {
      mode: 'xml',
      formatType: 'pretty-2',
    },
    history: [],
  },
  'password-generator': {
    input: '',
    output: '',
    options: {
      length: 16,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeSimilar: false,
      excludeAmbiguous: false,
      quantity: 1,
    },
    history: [],
  },
  'format-converter': {
    input: '',
    output: '',
    options: {
      fromFormat: 'json',
      toFormat: 'yaml',
      indent: 2,
      csvDelimiter: ',',
    },
    history: [],
  },
  'timestamp-cron': {
    input: '',
    output: '',
    options: {
      mode: 'timestamp',
      unit: 'auto',
    },
    history: [],
  },
  'jwt-inspector': {
    input: '',
    output: '',
    options: {
      outputScope: 'payload',
    },
    history: [],
  },
  'id-generator': {
    input: '',
    output: '',
    options: {
      type: 'uuid-v4',
      quantity: 10,
      uppercase: false,
      noHyphens: false,
      lowercase: false,
      nanoLength: 21,
      nanoPreset: 'urlSafe',
      customAlphabet: '',
      outputFormat: 'lines',
    },
    history: [],
  },
};

function loadPersistedSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { activeTool: 'case-converter', tools: initialToolsState };
    const parsed = JSON.parse(raw);
    const mergedTools = { ...initialToolsState };
    if (parsed.tools && typeof parsed.tools === 'object') {
      for (const toolId of Object.keys(initialToolsState)) {
        if (EPHEMERAL_TOOLS.has(toolId)) continue;
        const saved = parsed.tools[toolId];
        if (!saved || typeof saved !== 'object') continue;
        mergedTools[toolId] = {
          ...initialToolsState[toolId],
          input: typeof saved.input === 'string' ? saved.input : initialToolsState[toolId].input,
          inputB: initialToolsState[toolId].inputB !== undefined && typeof saved.inputB === 'string'
            ? saved.inputB
            : initialToolsState[toolId].inputB,
          pattern: initialToolsState[toolId].pattern !== undefined && typeof saved.pattern === 'string'
            ? saved.pattern
            : initialToolsState[toolId].pattern,
          replacePattern: initialToolsState[toolId].replacePattern !== undefined && typeof saved.replacePattern === 'string'
            ? saved.replacePattern
            : initialToolsState[toolId].replacePattern,
          flags: initialToolsState[toolId].flags && saved.flags
            ? { ...initialToolsState[toolId].flags, ...saved.flags }
            : initialToolsState[toolId].flags,
          options: saved.options
            ? { ...initialToolsState[toolId].options, ...saved.options }
            : initialToolsState[toolId].options,
          history: Array.isArray(saved.history) ? saved.history.slice(0, 10) : [],
        };
      }
    }
    const activeTool = parsed.activeTool && initialToolsState[parsed.activeTool]
      ? parsed.activeTool
      : 'case-converter';
    return { activeTool, tools: mergedTools };
  } catch {
    return { activeTool: 'case-converter', tools: initialToolsState };
  }
}

let persistTimer = null;
function scheduleSessionPersist(state) {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      const serializableTools = {};
      for (const [toolId, data] of Object.entries(state.tools)) {
        if (EPHEMERAL_TOOLS.has(toolId)) continue;
        // Cap persisted draft size per tool to stay well under sessionStorage quota
        serializableTools[toolId] = {
          input: data.input.length <= 100_000 ? data.input : '',
          inputB: typeof data.inputB === 'string' && data.inputB.length <= 100_000 ? data.inputB : undefined,
          pattern: data.pattern,
          replacePattern: data.replacePattern,
          flags: data.flags,
          options: data.options,
          history: (data.history || []).filter((item) => item.length <= 20_000).slice(0, 10),
        };
      }
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ activeTool: state.activeTool, tools: serializableTools })
      );
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, 400);
}

const initialSession = loadPersistedSession();

export const useToolStore = create((set, get) => ({
  activeTool: initialSession.activeTool,
  backendOnline: true,
  remoteStatus: 'idle', // 'idle' | 'loading' | 'error'
  transformNonce: 0,
  suppressNextHistoryRecord: false,
  toast: null,
  sidebarExpanded: false,
  mobileSidebarOpen: false,
  shortcutsModalOpen: false,
  commandPaletteOpen: false,
  historyDrawerOpen: false,
  theme: localStorage.getItem('textura-theme') || 'dark',
  tools: initialSession.tools,

  setBackendOnline: (online) => set({ backendOnline: online }),
  setRemoteStatus: (remoteStatus) => set({ remoteStatus }),
  triggerTransform: () => set((state) => ({ transformNonce: state.transformNonce + 1 })),
  setSuppressNextHistoryRecord: (suppress) => set({ suppressNextHistoryRecord: suppress }),

  showToast: ({ message, actionLabel = null, onAction = null, variant = 'info' }) =>
    set({
      toast: {
        id: Date.now(),
        message,
        actionLabel,
        onAction,
        variant,
      },
    }),
  dismissToast: () => set({ toast: null }),

  setActiveTool: (toolId) => {
    set({ activeTool: toolId, remoteStatus: 'idle' });
    scheduleSessionPersist(get());
  },

  setSidebarExpanded: (expanded) => set({ sidebarExpanded: expanded }),
  toggleSidebarExpanded: () => set((state) => ({ sidebarExpanded: !state.sidebarExpanded })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  toggleMobileSidebarOpen: () => set((state) => ({ mobileSidebarOpen: !state.mobileSidebarOpen })),

  setShortcutsModalOpen: (open) => set({ shortcutsModalOpen: open }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setHistoryDrawerOpen: (open) => set({ historyDrawerOpen: open }),

  setTheme: (theme) => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    localStorage.setItem('textura-theme', theme);
    set({ theme });
  },
  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(nextTheme);
    localStorage.setItem('textura-theme', nextTheme);
    set({ theme: nextTheme });
  },

  updateToolInput: (toolId, value, { fromHistory = false } = {}) => {
    set((state) => ({
      suppressNextHistoryRecord: fromHistory,
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          input: value,
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  updateToolInputB: (toolId, value) => {
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          inputB: value,
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  updateToolPattern: (toolId, value) => {
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          pattern: value,
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  updateToolReplacePattern: (toolId, value) => {
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          replacePattern: value,
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  toggleToolFlag: (toolId, flag) => {
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          flags: {
            ...state.tools[toolId].flags,
            [flag]: !state.tools[toolId].flags[flag],
          },
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  updateToolOutput: (toolId, value) => set((state) => {
    if (state.tools[toolId]?.output === value) return {};
    return {
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          output: value,
        },
      },
    };
  }),

  setToolOption: (toolId, optionKey, optionValue) => {
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          options: {
            ...state.tools[toolId].options,
            [optionKey]: optionValue,
          },
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  toggleToolOption: (toolId, optionKey) => {
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          options: {
            ...state.tools[toolId].options,
            [optionKey]: !state.tools[toolId].options[optionKey],
          },
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  clearToolInput: (toolId) => {
    const current = get().tools[toolId];
    const defaultState = initialToolsState[toolId];
    const hasContent = Boolean(
      current?.input ||
      current?.inputB ||
      current?.pattern ||
      current?.replacePattern ||
      current?.output
    );
    const snapshot = {
      input: current?.input || '',
      inputB: current?.inputB,
      pattern: current?.pattern,
      replacePattern: current?.replacePattern,
      output: current?.output || '',
    };

    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          input: '',
          inputB: defaultState.inputB !== undefined ? '' : undefined,
          pattern: defaultState.pattern !== undefined ? '' : undefined,
          replacePattern: defaultState.replacePattern !== undefined ? '' : undefined,
          output: '',
        },
      },
    }));
    scheduleSessionPersist(get());

    if (hasContent && !EPHEMERAL_TOOLS.has(toolId)) {
      get().showToast({
        message: 'Workspace cleared.',
        actionLabel: 'Undo',
        onAction: () => {
          set((state) => ({
            tools: {
              ...state.tools,
              [toolId]: {
                ...state.tools[toolId],
                ...snapshot,
              },
            },
          }));
          scheduleSessionPersist(get());
        },
      });
    }
  },

  swapToolInputOutput: (toolId) => {
    const current = get().tools[toolId];
    if (!current || !current.output) return;
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...current,
          input: String(current.output),
          output: String(current.input || ''),
        },
      },
    }));
    scheduleSessionPersist(get());
  },

  sendOutputToTool: (targetToolId, text, { slot = 'input' } = {}) => {
    const state = get();
    const target = state.tools[targetToolId];
    if (!target || typeof text !== 'string' || text.trim() === '') return;

    const sourceToolId = state.activeTool;
    const field = slot === 'inputB' && target.inputB !== undefined ? 'inputB' : 'input';
    const previousValue = target[field] || '';

    set((current) => ({
      activeTool: targetToolId,
      remoteStatus: 'idle',
      tools: {
        ...current.tools,
        [targetToolId]: {
          ...current.tools[targetToolId],
          [field]: text,
        },
      },
    }));
    scheduleSessionPersist(get());

    const targetName = TOOL_BY_ID[targetToolId]?.name || targetToolId;
    const slotSuffix = field === 'inputB' ? ' (Text B)' : targetToolId === 'diff-viewer' ? ' (Text A)' : '';
    get().showToast({
      message: `Sent output to ${targetName}${slotSuffix}.`,
      actionLabel: 'Undo',
      onAction: () => {
        set((current) => ({
          activeTool: sourceToolId,
          remoteStatus: 'idle',
          tools: {
            ...current.tools,
            [targetToolId]: {
              ...current.tools[targetToolId],
              [field]: previousValue,
            },
          },
        }));
        scheduleSessionPersist(get());
      },
    });
  },

  addHistoryEntry: (toolId, text) => {
    if (EPHEMERAL_TOOLS.has(toolId)) return;
    if (!text || text.trim() === '') return;
    const history = get().tools[toolId].history || [];
    if (history[0] === text) return;
    const newHistory = [text, ...history.filter((t) => t !== text)].slice(0, 10);
    set((state) => ({
      tools: {
        ...state.tools,
        [toolId]: {
          ...state.tools[toolId],
          history: newHistory,
        },
      },
    }));
    scheduleSessionPersist(get());
  },
}));
