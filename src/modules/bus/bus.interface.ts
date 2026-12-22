export type BusType = 'AC' | 'NON_AC' | 'SLEEPER';

export interface BusInput {
  operatorId: string;
  busNumber: string;
  type: BusType;
  rows: number;
  seatsPerRow: number;
}
