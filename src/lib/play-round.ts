export type PlayRoundState = {
  picked: number | null;
  busy: boolean;
  err: string | null;
  showPast: boolean;
  verseReady: boolean;
};

export const playRoundInitial: PlayRoundState = {
  picked: null,
  busy: false,
  err: null,
  showPast: false,
  verseReady: true,
};

export type PlayRoundAction =
  | { type: "pick"; choice: number }
  | { type: "ok"; verseReady?: boolean }
  | { type: "fail"; message: string }
  | { type: "next" }
  | { type: "reset" }
  | { type: "busy"; value: boolean }
  | { type: "err"; message: string | null }
  | { type: "past"; value: boolean }
  | { type: "verse-ready" };

export function playRoundReducer(state: PlayRoundState, action: PlayRoundAction): PlayRoundState {
  switch (action.type) {
    case "pick":
      if (state.picked !== null || state.busy) return state;
      return { ...state, picked: action.choice, busy: true, err: null };
    case "ok":
      return { ...state, busy: false, verseReady: action.verseReady ?? true };
    case "fail":
      return { ...state, picked: null, busy: false, err: action.message };
    case "next":
      return { ...playRoundInitial, err: state.err };
    case "reset":
      return { ...playRoundInitial };
    case "busy":
      return { ...state, busy: action.value };
    case "err":
      return { ...state, err: action.message };
    case "past":
      return { ...state, showPast: action.value };
    case "verse-ready":
      return { ...state, verseReady: true };
    default:
      return state;
  }
}
