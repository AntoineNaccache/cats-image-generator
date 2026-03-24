import { Injectable } from '@nestjs/common';
import { SupabaseService } from './supabase/supabase.service';

@Injectable()
export class AppService {
  constructor(private supabaseService: SupabaseService) {}

  async getHealth() {
    const checks = {
      supabase_jwt_secret: !!process.env.SUPABASE_JWT_SECRET,
      mistral_api_key: !!process.env.MISTRAL_API_KEY,
      supabase: false,
    };

    try {
      const { error } = await this.supabaseService.getClient()
        .from('users')
        .select('id')
        .limit(1);
      checks.supabase = !error;
    } catch {
      checks.supabase = false;
    }

    const allOk = Object.values(checks).every(Boolean);
    return {
      status: allOk ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      checks,
    };
  }
}
