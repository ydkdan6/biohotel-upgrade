import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL! || 'https://shqnagugxdklfnpaarde.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY! || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNocW5hZ3VneGRrbGZucGFhcmRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYwNzkzMjksImV4cCI6MjA3MTY1NTMyOX0.9x58pDqCeLajPiklMOn8almtC2BpK6Hix6YxRHFm_aU';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const PAYSTACK_PUBLIC_KEY = 'pk_test_593b7dee58760f90640a3ae15a6b7fbcdee662ee';