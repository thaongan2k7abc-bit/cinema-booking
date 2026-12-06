import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export const MAX_SEATS = 8;
export const HOLD_DURATION_SECONDS = 5 * 60;

interface SeatState {
  showtimeId: string | null;
  selected: string[]; 
  secondsLeft: number;
  expired: boolean;
}

const initialState: SeatState = {
  showtimeId: null,
  selected: [],
  secondsLeft: HOLD_DURATION_SECONDS,
  expired: false,
};

const seatSlice = createSlice({
  name: "seats",
  initialState,
  reducers: {
    initSession(state, action: PayloadAction<string>) {
      state.showtimeId = action.payload;
      state.selected = [];
      state.secondsLeft = HOLD_DURATION_SECONDS;
      state.expired = false;
    },
    toggleSeat(state, action: PayloadAction<string>) {
      const seat = action.payload;
      if (state.expired) {
        state.secondsLeft = HOLD_DURATION_SECONDS;
        state.expired = false;
      }
      if (state.selected.includes(seat)) {
        state.selected = state.selected.filter((s) => s !== seat);
      } else if (state.selected.length < MAX_SEATS) {
        state.selected.push(seat);
      }
    },
    removeSeats(state, action: PayloadAction<string[]>) {
      const toRemove = new Set(action.payload);
      state.selected = state.selected.filter((s) => !toRemove.has(s));
    },
    tickCountdown(state) {
      if (state.secondsLeft > 1) {
        state.secondsLeft -= 1;
      } else if (state.secondsLeft === 1) {
        state.secondsLeft = 0;
        state.selected = [];
        state.expired = true;
      }
    },
    resetCountdown(state) {
      state.secondsLeft = HOLD_DURATION_SECONDS;
      state.expired = false;
    },
    clearSeats(state) {
      state.selected = [];
    },
  },
});

export const {
  initSession,
  toggleSeat,
  removeSeats,
  tickCountdown,
  resetCountdown,
  clearSeats,
} = seatSlice.actions;

export default seatSlice.reducer;