
import { Injectable } from '@nestjs/common';
import { Cat, Cat_with_image } from './interfaces/cat.interface';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class CatsService {
  constructor(private supabaseService: SupabaseService) {}

  async create(cat: Pick<Cat, 'name' | 'age' | 'breed'>): Promise<Cat> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .insert(cat)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create cat: ${error?.message}`);
    }

    return data as Cat;
  }

  async create_with_image(cat: Pick<Cat_with_image, 'name' | 'age' | 'breed' | 'image_path'> & { user_id: string }): Promise<Cat_with_image> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .insert(cat)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create cat with image: ${error?.message}`);
    }

    return data as Cat_with_image;
  }

  async countTodayByUser(userId: string): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const { count, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', startOfDay.toISOString());

    if (error) throw new Error(`Failed to count cats: ${error.message}`);
    return count ?? 0;
  }

  async findAll(): Promise<Cat[]> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .select('*')
      .not('image_path', 'is', null)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch cats: ${error.message}`);
    }

    return (data ?? []) as Cat[];
  }

  async findAll_processed(): Promise<Cat_with_image[]> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .select('*')
      .not('image_path', 'is', null);

    if (error) {
      throw new Error(`Failed to fetch processed cats: ${error.message}`);
    }

    return (data ?? []) as Cat_with_image[];
  }
}
