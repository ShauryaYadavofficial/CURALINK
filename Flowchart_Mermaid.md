graph TD
    Start([User Visits CuraLink]) --> Input["📝 Patient Input Form<br/>- Name (optional)<br/>- Disease (required)<br/>- Location (optional)"]
    
    Input --> SessionCreate["📦 Create/Load Session<br/>Store patient context"]
    
    SessionCreate --> UserQuery["👤 User Enters Query"]
    
    UserQuery --> LLMClassify["🤖 LLM Intent Classification<br/>(Ollama Llama 3.1)"]
    
    LLMClassify --> IntentCheck{Query Intent?}
    
    IntentCheck -->|Followup| FollowUp["Continue with<br/>current disease"]
    IntentCheck -->|NewTopic| NewTopic["Switch to<br/>new disease"]
    IntentCheck -->|MultiTopic| MultiTopic["Handle multiple<br/>diseases in parallel"]
    IntentCheck -->|General| General["No disease context"]
    
    FollowUp --> QueryExpand["🔍 Query Expansion<br/>- Extract keywords<br/>- Enhance with medical terms<br/>- Create search query"]
    NewTopic --> QueryExpand
    MultiTopic --> SplitQuery["Split into N queries<br/>one per topic"]
    General --> QueryExpand
    
    SplitQuery --> QueryExpand
    
    QueryExpand --> ParallelFetch["⚡ Parallel Data Retrieval"]
    
    ParallelFetch --> PubMed["🔬 PubMed<br/>(up to 100)<br/>- Year extraction<br/>  (ArticleDate first)"]
    ParallelFetch --> OpenAlex["📚 OpenAlex<br/>(up to 100)"]
    ParallelFetch --> Trials["🏥 ClinicalTrials.gov<br/>(up to 50)"]
    
    PubMed --> Dedup["🔄 Deduplication<br/>Merge & clean results"]
    OpenAlex --> Dedup
    Trials --> Dedup
    
    Dedup --> Filter["⚔️ Filtering Pipeline"]
    
    Filter --> MustHave["Must-Have Check:<br/>Title contains<br/>main disease keyword<br/><br/>❌ Missing: 0.2x penalty<br/>✅ Present: 1.0x multiplier"]
    
    MustHave --> RankingModule["📊 Multi-Factor Ranking"]
    
    RankingModule --> BM25["BM25 Score<br/>(Keyword Relevance)<br/>Weight: 50%"]
    RankingModule --> Recency["⏰ Recency Score<br/>Year Decay 8%/year<br/>Unknown years: 0.4<br/>Weight: 25%"]
    RankingModule --> Credibility["🏅 Source Credibility<br/>PubMed: 1.0<br/>ClinicalTrials: 0.95<br/>OpenAlex: 0.7<br/>Weight: 25%"]
    
    BM25 --> FinalScore["Final Score =<br/>(BM25 × 0.5) +<br/>(Recency × 0.25) +<br/>(Credibility × 0.25) ×<br/>MustHaveFilter"]
    Recency --> FinalScore
    Credibility --> FinalScore
    
    FinalScore --> GetTopK["Get Top-8 Publications<br/>& Top-5 Trials"]
    
    GetTopK --> SemanticOpt{Embeddings<br/>Available?}
    
    SemanticOpt -->|Yes| Semantic["✨ Semantic Re-ranking<br/>- Get query embedding<br/>- Compare with doc vectors<br/>- Cosine similarity<br/>- Hybrid: 60% Semantic +<br/>  40% BM25<br/>- Re-rank final results"]
    SemanticOpt -->|No| SkipSemantic["⏭️ Skip (graceful<br/>degradation)"]
    
    Semantic --> RankedResults["Semantically Ranked<br/>Publications & Trials"]
    SkipSemantic --> RankedResults
    
    RankedResults --> LLMGenerate["🧠 LLM Response Generation<br/>(Ollama Llama 3.1)<br/><br/>GUARANTEED OUTPUT:<br/>✅ conditionOverview<br/>✅ researchInsights[]<br/>✅ clinicalTrialsSummary<br/>✅ recommendation<br/>✅ disclaimer<br/><br/>⚠️ Never returns null"]
    
    LLMGenerate --> ResponseFormat["Structured JSON Response"]
    
    ResponseFormat --> SessionStore["💾 Store in Session<br/>Persist messages to DB"]
    
    SessionStore --> UIRender["🎨 Render Chat UI<br/>- User message bubble<br/>- AI response bubble<br/>- Sources with citations<br/>- Trial cards<br/>- Insights sections"]
    
    UIRender --> DisplayOptions["🎛️ User Options"]
    
    DisplayOptions --> FollowUpQ["💬 Ask Follow-up<br/>Question"]
    DisplayOptions --> SwitchTopic["🔄 Switch Topic<br/>New Disease"]
    DisplayOptions --> Export["📥 Export to PDF<br/>Button (if messages > 0)"]
    
    FollowUpQ --> UserQuery
    SwitchTopic --> UserQuery
    
    Export --> PDFFilter["Filter messages<br/>by disease"]
    
    PDFFilter --> PDFGenerate["Generate PDF Report<br/>- Patient Info<br/>- Filtered messages<br/>- Analysis summary<br/>- Sources<br/>- Trials<br/>- Disclaimer<br/>- Timestamp"]
    
    PDFGenerate --> PDFDownload["📄 Download PDF<br/>CuraLink_[Name]_[Date].pdf"]
    
    PDFDownload --> End([Complete])
    
    style Start fill:#90EE90
    style End fill:#FFB6C6
    style LLMClassify fill:#87CEEB
    style ParallelFetch fill:#FFD700
    style MustHave fill:#FF6B6B
    style RankingModule fill:#FF8C00
    style LLMGenerate fill:#87CEEB
    style Semantic fill:#DDA0DD
    style UIRender fill:#98FB98
    style Export fill:#32CD32
    style PDFDownload fill:#32CD32
