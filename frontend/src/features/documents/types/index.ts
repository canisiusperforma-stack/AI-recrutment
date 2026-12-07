export interface DocumentOut {
  id: string;
  filename: string;
  type: "CV" | "COVER_LETTER" | "OTHER";
  mime_type: string;
  size: number;
  version: number;
  is_primary: boolean;
  checksum: string;
  url: string;
  created_at: string;
}

export interface DocumentList {
  items: DocumentOut[];
  total: number;
}
