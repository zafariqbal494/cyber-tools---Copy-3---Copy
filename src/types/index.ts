export interface Review {
  id: number;
  user_name: string;
  content: string;
  rating: number;
  created_at: string;
  helpful_count: number;
  marked_helpful: boolean;
} 