export interface Course {
  id: string;
  name: string;
  shortDescription: string;
  description: string;
  icon: 'network' | 'database' | 'search' | 'key' | 'lock' | 'file-lock';
  category: string;
  purchaseCount: number;
  price: number;
  specifications: string[];
  faqs?: { question: string; answer: string }[];
  image_url?: string;
}

// Empty array - courses will only be loaded from the backend API
export const courses: Course[] = [];
