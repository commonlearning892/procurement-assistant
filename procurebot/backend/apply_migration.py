"""Apply database migration to Supabase using Python client."""
import os
from supabase import create_client, Client

# Supabase credentials
SUPABASE_URL = "https://vvuxekbdazlgbdzelmpy.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA4MzAsImV4cCI6MjA3NzM0NjgzMH0.xjdAOFWAGm2nfaxvQvCRqy3DGJVvIVpYvd84HlJoi3c"

print("Connecting to Supabase...")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Test connection by checking if we can query
try:
    print("Testing connection...")
    # Try to list tables
    result = supabase.table('tenants').select('*').limit(1).execute()
    print("✅ Tables already exist or connection successful")
except Exception as e:
    print(f"Tables not found (expected on first run): {e}")
    print("\n⚠️  Note: The anon key cannot execute DDL (CREATE TABLE) statements.")
    print("Please apply the migration manually via Supabase Dashboard SQL Editor:")
    print("https://supabase.com/dashboard/project/vvuxekbdazlgbdzelmpy/sql")
