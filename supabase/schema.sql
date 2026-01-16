-- =====================================================
-- Learn with Jiji - Database Schema
-- Supabase SQL Migration File
-- =====================================================

-- Enable UUID extension (usually enabled by default in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLES
-- =====================================================

-- Profiles table: Stores user profile information
-- Linked to Supabase Auth users
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    organization TEXT,
    role TEXT DEFAULT 'learner', -- learner, instructor, admin
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Resources table: Stores learning content metadata
CREATE TABLE IF NOT EXISTS resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL CHECK (type IN ('ppt', 'video', 'image', 'text')),
    storage_path TEXT, -- Path in Supabase Storage
    url TEXT, -- Public URL or signed URL
    tags TEXT[] DEFAULT '{}', -- Array of tags for search matching
    keywords TEXT[] DEFAULT '{}', -- Keywords for content matching
    content_summary TEXT, -- Brief summary for AI matching
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    is_public BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Queries table: Stores user queries and responses
CREATE TABLE IF NOT EXISTS queries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    query_text TEXT NOT NULL,
    response_text TEXT,
    matched_resource_ids UUID[] DEFAULT '{}', -- Resources returned for this query
    session_id UUID, -- For grouping conversation threads
    feedback_rating INTEGER CHECK (feedback_rating >= 1 AND feedback_rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- INDEXES for better query performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
CREATE INDEX IF NOT EXISTS idx_resources_tags ON resources USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_resources_keywords ON resources USING GIN(keywords);
CREATE INDEX IF NOT EXISTS idx_resources_is_public ON resources(is_public);
CREATE INDEX IF NOT EXISTS idx_queries_user_id ON queries(user_id);
CREATE INDEX IF NOT EXISTS idx_queries_session_id ON queries(session_id);
CREATE INDEX IF NOT EXISTS idx_queries_created_at ON queries(created_at DESC);

-- Full-text search index on resources
CREATE INDEX IF NOT EXISTS idx_resources_search ON resources 
    USING GIN(to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(content_summary, '')));

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE queries ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Allow insert during signup (service role or trigger)
CREATE POLICY "Enable insert for auth users" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- RESOURCES POLICIES
-- Anyone authenticated can view public resources
CREATE POLICY "Anyone can view public resources" ON resources
    FOR SELECT USING (is_public = true);

-- Users can view resources they created
CREATE POLICY "Users can view own resources" ON resources
    FOR SELECT USING (auth.uid() = created_by);

-- Only resource creators can update their resources
CREATE POLICY "Users can update own resources" ON resources
    FOR UPDATE USING (auth.uid() = created_by);

-- Only resource creators can delete their resources
CREATE POLICY "Users can delete own resources" ON resources
    FOR DELETE USING (auth.uid() = created_by);

-- Authenticated users can create resources
CREATE POLICY "Authenticated users can create resources" ON resources
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- QUERIES POLICIES
-- Users can view their own queries
CREATE POLICY "Users can view own queries" ON queries
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own queries
CREATE POLICY "Users can insert own queries" ON queries
    FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Users can update their own queries (for feedback)
CREATE POLICY "Users can update own queries" ON queries
    FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_resources_updated_at
    BEFORE UPDATE ON resources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function to search resources by query text
CREATE OR REPLACE FUNCTION search_resources(search_query TEXT, limit_count INTEGER DEFAULT 10)
RETURNS TABLE (
    id UUID,
    title TEXT,
    description TEXT,
    type TEXT,
    url TEXT,
    storage_path TEXT,
    tags TEXT[],
    relevance_score REAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        r.id,
        r.title,
        r.description,
        r.type,
        r.url,
        r.storage_path,
        r.tags,
        ts_rank(
            to_tsvector('english', coalesce(r.title, '') || ' ' || coalesce(r.description, '') || ' ' || coalesce(r.content_summary, '')),
            plainto_tsquery('english', search_query)
        ) AS relevance_score
    FROM resources r
    WHERE r.is_public = true
    AND (
        to_tsvector('english', coalesce(r.title, '') || ' ' || coalesce(r.description, '') || ' ' || coalesce(r.content_summary, '')) 
        @@ plainto_tsquery('english', search_query)
        OR search_query ILIKE ANY(r.keywords)
        OR search_query ILIKE ANY(r.tags)
        OR r.title ILIKE '%' || search_query || '%'
        OR r.description ILIKE '%' || search_query || '%'
    )
    ORDER BY relevance_score DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- SAMPLE DATA
-- =====================================================

-- Insert sample resources for testing
-- Note: In production, these would be added by admins/instructors

INSERT INTO resources (title, description, type, url, tags, keywords, content_summary, is_public)
VALUES 
    (
        'Introduction to RAG',
        'A comprehensive presentation explaining Retrieval-Augmented Generation',
        'ppt',
        'https://your-supabase-project.supabase.co/storage/v1/object/public/resources/rag-intro.pptx',
        ARRAY['RAG', 'AI', 'LLM', 'retrieval', 'generation'],
        ARRAY['RAG', 'retrieval augmented generation', 'LLM', 'AI', 'machine learning'],
        'This presentation covers the fundamentals of Retrieval-Augmented Generation (RAG), including how it combines search with large language models to improve accuracy by retrieving relevant information from external data sources.',
        true
    ),
    (
        'What is RAG? Retrieval-Augmented Generation Explained',
        'Video tutorial explaining RAG concepts with practical examples',
        'video',
        'https://your-supabase-project.supabase.co/storage/v1/object/public/resources/rag-explained.mp4',
        ARRAY['RAG', 'AI', 'tutorial', 'video', 'LLM'],
        ARRAY['RAG', 'retrieval augmented generation', 'AI video', 'tutorial', 'explanation'],
        'A detailed video explanation of RAG technology, covering how it retrieves data from external sources, uses language models to generate answers, and enhances the accuracy of AI responses.',
        true
    ),
    (
        'Introduction to Machine Learning',
        'Beginner-friendly presentation on ML fundamentals',
        'ppt',
        'https://your-supabase-project.supabase.co/storage/v1/object/public/resources/ml-intro.pptx',
        ARRAY['ML', 'machine learning', 'AI', 'basics', 'introduction'],
        ARRAY['machine learning', 'ML', 'artificial intelligence', 'supervised learning', 'unsupervised learning'],
        'An introductory presentation covering machine learning basics, types of ML (supervised, unsupervised, reinforcement), and common applications.',
        true
    ),
    (
        'Neural Networks Deep Dive',
        'Advanced video content on neural network architectures',
        'video',
        'https://your-supabase-project.supabase.co/storage/v1/object/public/resources/neural-networks.mp4',
        ARRAY['neural networks', 'deep learning', 'AI', 'advanced'],
        ARRAY['neural networks', 'deep learning', 'CNN', 'RNN', 'transformers'],
        'A comprehensive video covering neural network architectures including CNNs, RNNs, and Transformers, with practical implementation examples.',
        true
    ),
    (
        'Prompt Engineering Best Practices',
        'Guide to effective prompt engineering for LLMs',
        'ppt',
        'https://your-supabase-project.supabase.co/storage/v1/object/public/resources/prompt-engineering.pptx',
        ARRAY['prompt engineering', 'LLM', 'ChatGPT', 'AI', 'best practices'],
        ARRAY['prompt engineering', 'prompts', 'LLM', 'ChatGPT', 'GPT'],
        'Learn effective techniques for crafting prompts that get better results from large language models, including examples and common pitfalls.',
        true
    );

-- =====================================================
-- STORAGE BUCKET SETUP (Run in Supabase Dashboard)
-- =====================================================
-- Note: Storage buckets need to be created via Supabase Dashboard or API
-- 
-- 1. Create a bucket named 'resources'
-- 2. Set the bucket to public (for public resources)
-- 3. Upload sample files:
--    - rag-intro.pptx
--    - rag-explained.mp4
--    - ml-intro.pptx
--    - neural-networks.mp4
--    - prompt-engineering.pptx
--
-- Storage policies are managed separately in Supabase Dashboard
