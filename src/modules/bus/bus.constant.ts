/** Seat labels A1, A2 ... for a rows × seatsPerRow layout. */
export const seatLabels = (rows: number, seatsPerRow: number) =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: seatsPerRow }, (_, c) => `${String.fromCharCode(65 + r)}${c + 1}`));
