import sys
import json
import PyPDF2
import re
import string
from collections import Counter
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import nltk
from nltk.corpus import stopwords

# Download NLTK resources (only needed on first run)
try:
    # Only download the resources we actually need
    nltk.download('stopwords', quiet=True)
    nltk.download('punkt', quiet=True)
    nltk.download('wordnet', quiet=True)
except Exception as e:
    print(f"Error downloading NLTK data: {e}", file=sys.stderr)

# Common technical skills and keywords to look for
COMMON_TECH_SKILLS = set([
    'python', 'java', 'javascript', 'js', 'react', 'node', 'nodejs', 'html', 'css',
    'sql', 'nosql', 'mongodb', 'postgresql', 'mysql', 'oracle', 'aws', 'azure',
    'cloud', 'docker', 'kubernetes', 'k8s', 'ci/cd', 'git', 'agile', 'scrum',
    'machine learning', 'ml', 'ai', 'data science', 'analytics', 'tableau', 'power bi',
    'excel', 'word', 'powerpoint', 'linux', 'windows', 'mac', 'ios', 'android',
    'mobile', 'web', 'frontend', 'backend', 'fullstack', 'ui', 'ux', 'design',
    'rest', 'api', 'graphql', 'json', 'xml', 'http', 'tcp/ip', 'networking',
    'security', 'encryption', 'devops', 'sre', 'testing', 'qa', 'jira', 'confluence'
])

def extract_text_from_pdf(pdf_path):
    """Extract text from a PDF file."""
    text = ""
    try:
        with open(pdf_path, 'rb') as pdf_file:
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            for page_num in range(len(pdf_reader.pages)):
                text += pdf_reader.pages[page_num].extract_text()
    except Exception as e:
        print(f"Error extracting text from PDF: {e}", file=sys.stderr)
    return text

def preprocess_text(text):
    """
    Simplified text preprocessing:
    - Convert to lowercase
    - Remove punctuation
    - Remove stopwords
    """
    if not text:
        return ""
        
    # Convert to lowercase
    text = text.lower()
    
    # Remove punctuation
    text = text.translate(str.maketrans('', '', string.punctuation))
    
    # Simple tokenization using split() instead of nltk's word_tokenize
    tokens = text.split()
    
    # Remove stopwords
    try:
        stop_words = set(stopwords.words('english'))
        filtered_tokens = [word for word in tokens if word not in stop_words and len(word) > 1]
    except Exception as e:
        print(f"Error with stopwords: {e}", file=sys.stderr)
        filtered_tokens = [word for word in tokens if len(word) > 1]
    
    return ' '.join(filtered_tokens)

def extract_skills_from_job(job_description):
    """Extract key skills and requirements from job description."""
    # Preprocess the job description
    processed_job = preprocess_text(job_description)
    words = processed_job.split()
    
    # Find common technical skills
    skills = set()
    for i in range(len(words)):
        # Check single words
        if words[i] in COMMON_TECH_SKILLS:
            skills.add(words[i])
        
        # Check two-word phrases
        if i < len(words) - 1:
            two_word = words[i] + ' ' + words[i+1]
            if two_word in COMMON_TECH_SKILLS:
                skills.add(two_word)
    
    # Look for years of experience patterns (e.g., "5+ years", "3-5 years")
    exp_patterns = re.findall(r'(\d+)[\+\-]?\s+years?', job_description.lower())
    experience_req = max([int(y) for y in exp_patterns]) if exp_patterns else 0
    
    # Look for education requirements
    edu_level = None
    if re.search(r'\b(phd|doctor|doctorate)\b', job_description.lower()):
        edu_level = "PhD"
    elif re.search(r'\b(master|msc|ms degree|ma degree)\b', job_description.lower()):
        edu_level = "Master's"
    elif re.search(r'\b(bachelor|bsc|bs degree|ba degree)\b', job_description.lower()):
        edu_level = "Bachelor's"
    
    return {
        "skills": list(skills),
        "experience": experience_req,
        "education": edu_level
    }

def calculate_tfidf_similarity(resume_text, job_description):
    """Calculate TF-IDF based similarity score."""
    try:
        # Use TF-IDF instead of simple CountVectorizer
        vectorizer = TfidfVectorizer()
        if not resume_text or not job_description:
            return 0
            
        tfidf_matrix = vectorizer.fit_transform([resume_text, job_description])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        return similarity
    except Exception as e:
        print(f"Error calculating TF-IDF similarity: {e}", file=sys.stderr)
        return 0

def check_skill_match(resume_text, skills):
    """Check for skills mentioned in the resume."""
    matched_skills = []
    
    # Convert to lowercase for case-insensitive matching
    resume_lower = resume_text.lower()
    
    for skill in skills:
        # Look for the skill as a whole word
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, resume_lower):
            matched_skills.append(skill)
    
    # Calculate skill match percentage
    skill_match_pct = len(matched_skills) / len(skills) if skills else 0
    
    return matched_skills, skill_match_pct

def analyze_resume(pdf_path, job_description):
    """Analyze resume against job description with enhanced matching."""
    try:
        # Extract text from resume
        resume_text = extract_text_from_pdf(pdf_path)
        if not resume_text:
            return {
                "score": 0,
                "error": "Could not extract text from resume"
            }
        
        # Extract key skills and requirements from job
        job_analysis = extract_skills_from_job(job_description)
        job_skills = job_analysis["skills"]
        
        # Preprocess texts for TF-IDF comparison
        processed_resume = preprocess_text(resume_text)
        processed_job = preprocess_text(job_description)
        
        # Calculate TF-IDF similarity
        tfidf_similarity = calculate_tfidf_similarity(processed_resume, processed_job)
        
        # Check for skill matches
        matched_skills, skill_match_pct = check_skill_match(resume_text, job_skills)
        
        # Check for experience mentions
        experience_patterns = re.findall(r'(\d+)[\+\-]?\s+years?', resume_text.lower())
        max_experience = max([int(y) for y in experience_patterns]) if experience_patterns else 0
        experience_match = 1.0 if max_experience >= job_analysis["experience"] else (
            max_experience / job_analysis["experience"] if job_analysis["experience"] > 0 else 0.5
        )
        
        # Calculate composite score
        # Weight: 40% TF-IDF similarity, 50% skill match, 10% experience match
        composite_score = (tfidf_similarity * 0.4) + (skill_match_pct * 0.5) + (experience_match * 0.1)
        
        # Convert to percentage
        final_score = min(int(composite_score * 100), 100)  # Cap at 100%
        
        return {
            "score": final_score,
            "skills_required": job_skills,
            "skills_matched": matched_skills,
            "skill_match_percentage": int(skill_match_pct * 100),
            "tfidf_similarity": int(tfidf_similarity * 100),
            "experience_match": int(experience_match * 100),
            "education_required": job_analysis["education"]
        }
    except Exception as e:
        print(f"Error in analyze_resume: {e}", file=sys.stderr)
        return {
            "score": 0,
            "error": f"Error analyzing resume: {str(e)}"
        }

if __name__ == "__main__":
    # Expect resume path and job description as arguments
    if len(sys.argv) < 3:
        print(json.dumps({"score": 0, "error": "Missing arguments"}))
        sys.exit(1)
    
    resume_path = sys.argv[1]
    job_description = sys.argv[2]
    
    try:
        result = analyze_resume(resume_path, job_description)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({
            "score": 0,
            "error": f"Unhandled error: {str(e)}"
        }))
        sys.exit(1)
