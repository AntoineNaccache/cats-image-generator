
export interface Cat {
  id: string;
  name: string;
  age: number;
  breed: string;
  image_path?: string;
  user_id?: string;
  created_at: Date;
}

export interface Cat_with_image extends Cat {
  image_path: string;
}
