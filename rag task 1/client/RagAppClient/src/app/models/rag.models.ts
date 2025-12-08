export interface RagDocument {
  title: string;
  type: string;
  level: string;
  tags: string[];
  text: string;
  score: number;
}

export interface AskResponse {
  answer: string;
  documents: RagDocument[];
}
