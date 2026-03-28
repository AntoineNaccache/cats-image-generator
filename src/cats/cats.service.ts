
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

  async create_with_image(cat: {
    name?: string | null;
    age: number;
    breed: string;
    image_path: string;
    user_id: string;
    painting_title?: string | null;
    painting_artist?: string | null;
  }): Promise<Cat> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .insert(cat)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create cat with image: ${error?.message}`);
    }

    return data as Cat;
  }

  async findOne(id: string): Promise<Cat | null> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return null;
    return data as Cat;
  }

  async updateName(id: string, name: string): Promise<Cat> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('cats')
      .update({ name })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update cat name: ${error?.message}`);
    }

    return data as Cat;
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
      .not('name', 'is', null)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch cats: ${error.message}`);
    }

    const cats = (data ?? []) as Cat[];

    const { data: likes } = await this.supabaseService
      .getClient()
      .from('cat_likes')
      .select('cat_id');

    const likesMap: Record<string, number> = {};
    for (const row of likes ?? []) {
      likesMap[row.cat_id] = (likesMap[row.cat_id] ?? 0) + 1;
    }

    return cats.map(cat => ({ ...cat, likes_count: likesMap[cat.id] ?? 0 }));
  }

  async toggleLike(catId: string, userId: string): Promise<{ liked: boolean; likes_count: number }> {
    const { data: existing } = await this.supabaseService
      .getClient()
      .from('cat_likes')
      .select('id')
      .eq('cat_id', catId)
      .eq('user_id', userId)
      .maybeSingle();

    let liked: boolean;
    if (existing) {
      await this.supabaseService
        .getClient()
        .from('cat_likes')
        .delete()
        .eq('cat_id', catId)
        .eq('user_id', userId);
      liked = false;
    } else {
      await this.supabaseService
        .getClient()
        .from('cat_likes')
        .insert({ cat_id: catId, user_id: userId });
      liked = true;
    }

    const { count } = await this.supabaseService
      .getClient()
      .from('cat_likes')
      .select('*', { count: 'exact', head: true })
      .eq('cat_id', catId);

    return { liked, likes_count: count ?? 0 };
  }

  async getLikedCatIds(userId: string): Promise<string[]> {
    const { data } = await this.supabaseService
      .getClient()
      .from('cat_likes')
      .select('cat_id')
      .eq('user_id', userId);

    return (data ?? []).map((row: { cat_id: string }) => row.cat_id);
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
