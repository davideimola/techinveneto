/** The span of time a run asks every Source about (ADR-0002). */
export interface Window {
  from: Date;
  to: Date;
  /** The run's present: an Event that ended before it is history, not something to hide. */
  now?: Date;
}
