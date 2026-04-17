# CuraLink - AI-Powered Medical Research Assistant

![Build Status](https://img.shields.io/badge/build-passing-brightgreen)
![Node.js](https://img.shields.io/badge/Node.js-v22.22.0-green)
![React](https://img.shields.io/badge/React-18.x-blue)
![License](https://img.shields.io/badge/license-MIT-blue)

## 📋 Overview

**CuraLink** is an intelligent medical research assistant that bridges the gap between patients, researchers, and healthcare professionals. It aggregates real-time clinical trial data, research publications, and medical insights to provide evidence-based information on diseases, treatments, and emerging therapies.

By leveraging advanced AI, semantic search, and comprehensive medical databases, CuraLink transforms complex medical research into accessible, structured insights while maintaining strict medical disclaimers and evidence citations.

### Live Demo
🚀 **Backend API:** [https://curalink-ugig.onrender.com](https://curalink-ugig.onrender.com)

---

## ✨ Key Features

### 🔍 **Intelligent Query Processing**
- Query expansion to capture synonyms and variations
- Multi-topic disease analysis
- Context-aware response generation
- Semantic reranking of results

### 📚 **Comprehensive Research Data**
- **PubMed Integration**: Access to 35+ million medical publications
- **OpenAlex Integration**: Scholarly research metadata and citations
- **Clinical Trials Database**: Real-time NCT clinical trial data
- **Automatic Deduplication**: Remove duplicate results across sources

### 🤖 **Advanced AI Capabilities**
- Groq LLM integration for fast, structured responses
- JSON-formatted outputs for structured data
- Evidence citation with source tracking ([PUB1], [TRIAL2], etc.)
- Conversation history and session management

### 💾 **Persistent Sessions**
- MongoDB-backed conversation history
- Multi-turn dialogue support
- Session-based patient context storage
- Sidebar history for quick reference

### 📱 **Modern Frontend**
- Responsive React UI with Tailwind CSS
- Real-time streaming responses
- Message formatting and source visualization
- PDF export capability
- Mobile-friendly design

### ⚕️ **Medical Compliance**
- Automatic medical disclaimers on all responses
- Evidence-based citations only
- No hallucination-prone answers
- Structured data validation

---

## 🏗️ Architecture

```
CuraLink/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── context/          # State management
│   │   ├── hooks/            # Custom React hooks
│   │   └── utils/            # Helper utilities
│   └── public/               # Static assets
│
├── server/                    # Express backend
│   ├── routes/               # API endpoints
│   ├── services/             # Business logic
│   │   ├── llmService.js     # Groq AI integration
│   │   ├── pubmedService.js  # PubMed API
│   │   ├── openAlexService.js # OpenAlex API
│   │   ├── clinicalTrialsService.js # Clinical trials
│   │   ├── queryExpander.js  # Query enhancement
│   │   ├── ranker.js         # Result ranking
│   │   ├── embeddingsService.js # Semantic search
│   │   └── deduplicator.js   # Duplicate removal
│   ├── models/               # MongoDB schemas
│   ├── utils/                # Utility functions
│   └── index.js              # Server entry point
│
└── docker-compose.yml        # Docker configuration
```

---

## 🛠️ Tech Stack

### Frontend
- **React 18.x** - UI framework
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Context API** - State management

### Backend
- **Node.js 22.x** - Runtime
- **Express.js** - Web framework
- **Mongoose** - MongoDB ODM
- **Groq API** - LLM inference
- **Axios** - HTTP requests

### Data Sources
- **PubMed API** - Medical publications
- **OpenAlex API** - Research metadata
- **ClinicalTrials.gov API** - Trial data

### Deployment
- **MongoDB Atlas** - Database (cloud)
- **Render** - Backend hosting
- **Git/GitHub** - Version control

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v16+ and **npm** or **yarn**
- **MongoDB** (local or Atlas)
- **Groq API Key** (free from [console.groq.com](https://console.groq.com))

### Local Development

#### 1. Clone the Repository
```bash
git clone https://github.com/ShauryaYadavofficial/CURALINK.git
cd CURALINK
```

#### 2. Setup Backend
```bash
cd server
npm install
```

Create `.env` file in `server/`:
```env
# MongoDB Connection
MONGO_URI=mongodb+srv://curalink_user:YOUR_PASSWORD@cluster0.w9nqeai.mongodb.net/?appName=Cluster0

# Groq API (get from https://console.groq.com)
GROQ_API_KEY=gsk_your_api_key_here

# Frontend URL
CLIENT_URL=http://localhost:3000

# Server Port
PORT=5000
```

Start the backend:
```bash
npm start
```

Server runs at `http://localhost:5000`

#### 3. Setup Frontend
```bash
cd client
npm install
```

Create `.env` file in `client/`:
```env
REACT_APP_API_URL=http://localhost:5000
```

Start the frontend:
```bash
npm start
```

Client runs at `http://localhost:3000`

---

## 📡 API Endpoints

### Chat
- `POST /api/chat/query` - Send a medical query
- `GET /api/chat/health` - Health check

### Sessions
- `GET /api/session/` - Get all sessions
- `GET /api/session/:sessionId` - Get specific session
- `POST /api/session/` - Create new session
- `PUT /api/session/:sessionId` - Update session

### Example Request
```bash
curl -X POST http://localhost:5000/api/chat/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What are the latest treatments for Type 2 Diabetes?",
    "disease": "Type 2 Diabetes",
    "sessionId": "session-123"
  }'
```

### Example Response
```json
{
  "conditionOverview": "Type 2 Diabetes is a metabolic disorder...",
  "researchInsights": [
    {
      "insight": "SGLT2 inhibitors show cardiovascular benefits...",
      "sourceRef": "[PUB1]",
      "confidence": "high"
    }
  ],
  "clinicalTrialsSummary": "Multiple Phase III trials ongoing for new GLP-1 agonists...",
  "recommendation": "Consult with your healthcare provider about personalized treatment options...",
  "disclaimer": "This is for informational purposes only. Always consult a qualified medical professional."
}
```

---

## 🌐 Deployment

### Deploy to Render (Backend)

1. **Connect GitHub Repository**
   - Go to [render.com](https://render.com)
   - Create new Web Service
   - Connect your GitHub repo

2. **Configure Build**
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`

3. **Set Environment Variables**
   ```
   MONGO_URI=mongodb+srv://curalink_user:PASSWORD@cluster0.xxx.mongodb.net/?appName=Cluster0
   GROQ_API_KEY=gsk_your_key_here
   CLIENT_URL=https://your-frontend-url.onrender.com
   PORT=10000
   ```

4. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment (2-5 minutes)

### Deploy Frontend (Optional)

Create a separate Render service for `client/`:
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Update `REACT_APP_API_URL` to your backend URL

---

## 🗄️ Database Setup

### MongoDB Atlas (Recommended)

1. Create Free Tier Cluster (M0)
2. Create Database User:
   - Username: `curalink_user`
   - Password: Auto-generate and save
3. Network Access: Allow `0.0.0.0/0`
4. Get Connection String from "Connect" → "Drivers"
5. Replace `<password>` with your actual password

**Connection String Format:**
```
mongodb+srv://curalink_user:YOUR_PASSWORD@cluster0.w9nqeai.mongodb.net/?appName=Cluster0
```

---

## 📊 How It Works

### Query Processing Flow

```
User Query
    ↓
Query Expansion (synonyms, variations)
    ↓
Parallel Search
    ├─→ PubMed (publications)
    ├─→ OpenAlex (research metadata)
    └─→ ClinicalTrials.gov (trials)
    ↓
Deduplication & Ranking
    ↓
Semantic Reranking (relevance)
    ↓
AI Response Generation (Groq LLM)
    ↓
Structured JSON Output + Citations
    ↓
User Display + Session Save
```

---

## 🔐 Security & Privacy

- ✅ Environment variables for all sensitive data
- ✅ CORS configured for specific origins
- ✅ Medical compliance with disclaimers
- ✅ No patient data storage beyond session ID
- ✅ All external API calls encrypted
- ✅ MongoDB Atlas encrypted at rest

---

## 📋 Environment Variables

### Backend (.env)
```env
MONGO_URI              # MongoDB connection string
GROQ_API_KEY          # Groq API key
CLIENT_URL            # Frontend URL
PORT                  # Server port (default: 5000)
```

### Frontend (.env)
```env
REACT_APP_API_URL     # Backend API URL
```

---

## 🐳 Docker Support

Run the entire stack with Docker:

```bash
docker-compose up --build
```

Services:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`
- MongoDB: `localhost:27017`

---

## 🧪 Testing

### Backend Health Check
```bash
curl http://localhost:5000/api/health
```

Response:
```json
{
  "status": "ok",
  "timestamp": "2024-04-17T10:00:00.000Z"
}
```

---

## 📝 Project Structure

```
server/
├── index.js                          # Entry point
├── package.json
├── .env                              # Environment config
├── routes/
│   ├── chat.js                       # Chat endpoints
│   └── session.js                    # Session endpoints
├── services/
│   ├── llmService.js                 # Groq integration
│   ├── pubmedService.js              # PubMed API
│   ├── openAlexService.js            # OpenAlex API
│   ├── clinicalTrialsService.js      # Clinical trials
│   ├── queryExpander.js              # Query processing
│   ├── ranker.js                     # Result ranking
│   ├── embeddingsService.js          # Embeddings
│   └── deduplicator.js               # Deduplication
├── models/
│   └── Session.js                    # MongoDB schema
└── utils/
    └── deduplicator.js               # Utility functions

client/
├── src/
│   ├── App.jsx
│   ├── index.js
│   ├── index.css
│   ├── components/
│   │   ├── ChatInterface.jsx
│   │   ├── MessageBubble.jsx
│   │   ├── Sidebar.jsx
│   │   ├── SourceCard.jsx
│   │   ├── StructuredInputForm.jsx
│   │   └── TrialCard.jsx
│   ├── context/
│   │   └── ChatContext.jsx
│   ├── hooks/
│   │   └── useChat.js
│   └── utils/
│       ├── apiConfig.js
│       └── pdfExport.js
├── public/
│   └── index.html
├── package.json
└── tailwind.config.js
```

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## ⚠️ Medical Disclaimer

**CuraLink is an informational tool only.** All information provided should not replace professional medical advice. Always consult with qualified healthcare professionals before making any health-related decisions.

---

## 📞 Support

For issues, questions, or suggestions:
- **GitHub Issues**: [Open an issue](https://github.com/ShauryaYadavofficial/CURALINK/issues)
- **Documentation**: Check the docs folder for detailed guides

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Groq** for fast LLM inference
- **PubMed/NCBI** for medical publication access
- **OpenAlex** for research metadata
- **ClinicalTrials.gov** for trial data
- **MongoDB Atlas** for database hosting

---

**Built with ❤️ for the medical research community**

---

## 📈 Roadmap

- [ ] User authentication and profiles
- [ ] Advanced search filters
- [ ] Research paper full-text access
- [ ] Multi-language support
- [ ] Mobile app (React Native)
- [ ] Integration with EHR systems
- [ ] Personalized recommendations
- [ ] Community features and forums

---

**Last Updated:** April 17, 2026
**Version:** 1.0.0
