export interface Answer<T> {
  status: number;
  message: string;
  response: T;
}
