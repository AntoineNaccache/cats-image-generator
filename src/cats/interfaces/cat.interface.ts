
export interface Cat {
  id: string;
  name?: string | null;
  age: number;
  breed: string;
  image_path?: string;
  user_id?: string;
  painting_title?: string | null;
  painting_artist?: string | null;
  created_at: Date;
  likes_count?: number;
}

export interface Cat_with_image extends Cat {
  image_path: string;
}
