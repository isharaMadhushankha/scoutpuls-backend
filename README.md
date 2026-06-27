
# ⚙️ ScoutPuls — Backend REST API Node

[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Azure SQL](https://img.shields.io/badge/Azure_SQL-0089D6?style=for-the-badge&logo=microsoftazure&logoColor=white)](https://azure.microsoft.com/en-us/products/azure-sql/database/)
[![Azure Cognitive](https://img.shields.io/badge/Azure_Cognitive_Services-00599C?style=for-the-badge&logo=microsoftazure&logoColor=white)](https://azure.microsoft.com/en-us/products/cognitive-services/)

This repository houses the cloud-native RESTful backend engine powering the **ScoutPuls** platform. Engineered with Node.js and Express.js, it facilitates secure multi-entity cloud queries, persistent multimedia storage handling, and real-time AI voice-to-text transcriptions.

---

## 📡 Live Production Gateways

- 🚀 **Live Production API Gateway:** [Azure App Service Endpoint](https://scoutpuls-backend-fng0akf9akhyhghp.southeastasia-01.azurewebsites.net)
- 🟢 **Microservice Health Status:** `GET` [Health Check Probe](https://scoutpuls-backend-fng0akf9akhyhghp.southeastasia-01.azurewebsites.net/health)

---

## 🛠️ Tech Stack Matrix

| Module Layer | Enterprise Technology | Implementation Purpose |
| :--- | :--- | :--- |
| **Runtime Engine** | Node.js | Asynchronous high-throughput request orchestration |
| **API Architecture** | Express.js | Modular router mapping and RESTful endpoint design |
| **Database Connector** | `mssql` (Native Node Client) | Driver pooling executing relational Azure SQL queries |
| **Object Ingestion SDK** | `@azure/storage-blob` | Programmatic orchestration of distributed cloud containers |
| **AI Processing** | `microsoft-cognitiveservices-speech-sdk` | Asynchronous cloud pipeline translating voice binary to text strings |
| **Stream Interceptor** | Multer Middleware | In-memory buffer extraction for multi-part audio/image payloads |

---

## 🏗️ Structural Architecture & Routing Layout


```

backend/
├── server.js                   # Application Entrypoint (Express init & middleware layers)
├── package.json                # Execution script arrays & module manifest
├── .env                        # Local target security configurations (Git ignored)
└── src/
├── config/
│   ├── azureConfig.js      # Global Azure SQL Pool and Blob Storage client initialization
│   └── badgesData.js       # Sri Lanka Scout badge metadata catalogs (Seed array)
├── controllers/
│   ├── scoutController.js  # Transaction management for profile assets, badges & curricula
│   └── newsController.js   # Audio buffer parsing & Azure Speech engine invocation
├── routes/
│   ├── scoutRoutes.js      # Target mappings for /api/scouts routing rules
│   └── newsRoutes.js       # Target mappings for /api/news routing rules
└── middlewares/
└── multer.js           # Memory storage engine configuration for multi-part file interceptors

```

---

## ⚙️ Configuration & Environment Orchestration

### Prerequisites
- **Node.js** v18+ stable runtime environment.
- Provisioned **Azure SQL Database** engine instance.
- An **Azure Storage Account** hosting a designated, private container labeled `scoutpuls-media`.
- A provisioned **Azure Cognitive Services resource** (Cognitive Speech service instance).

### 1. Environment Variable Setup
Populate a `.env` deployment template file directly inside your local root tree:

```env
PORT=5000
SQL_USER=your_azure_sql_admin_username
SQL_PASSWORD=your_azure_sql_secure_password
SQL_DATABASE=ScoutDB
SQL_SERVER=your-server.database.windows.net
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=...
AZURE_SPEECH_KEY=your_azure_speech_cognitive_subscription_key
AZURE_SPEECH_REGION=centralindia
AZURE_CONTAINER_NAME=scoutpuls-media

```

### 2. Dependency Resolution & Launch

```bash
# Clone the resource node
git clone [https://github.com/isharaMadhushankha/scoutpuls-backend.git](https://github.com/isharaMadhushankha/scoutpuls-backend.git)
cd scoutpuls-backend

# Resolve production and developer module dependency trees
npm install

# Launch execution under active dev reload state
npm run dev

# Fire compilation inside local isolated production target
npm start

```

The localized gateway binds to port `http://localhost:5000` by default.

---

## 📡 Comprehensive API Directory

### System Integrity Probes

* `GET /health` — Verifies system runtimes and returns operational JSON microservice parameters.

### Scout Profile & Resources Interface (`/api/scouts`)

| Route Target | Operations | Expected Payload Parameters | Structural Scope |
| --- | --- | --- | --- |
| `GET /` | Query | None | Aggregates all registered scouts alongside mapped badge objects |
| `POST /` | Creation | Multipart Form: `name`, `troopNo`, `photo` (Optional Binary) | Streams image to Blob storage, registers record in SQL mapping |
| `DELETE /:id` | Destructive | URI Parameter: Scout structural target `id` | Drops the target entry from the database ecosystem |
| `PUT /:id/status` | Modification | JSON Payload: `status` (`"Present"` | `"Absent"`) | Updates attendance logs |
| `POST /award` | Creation | JSON Payload: `scoutId`, `badgeId` | Commits an entry inside the relational junction mapping table |
| `GET /badges` | Query | None | Pulls down the complete Sri Lanka master badge catalog |
| `PUT /badges/:id` | Modification | Multipart Form: `name`, `description`, `category`, `icon` (Optional) | Overwrites system metadata and asset icons |
| `PUT /programs/:id` | Modification | Multipart Form: `name`, `ageGroup`, `description`, `syllabus` (JSON), `image`, `file` (PDF) | Re-maps curriculum fields and stores guide files |

### Speech Conversion & News Registry (`/api/news`)

| Route Target | Operations | Expected Payload Parameters | Structural Scope |
| --- | --- | --- | --- |
| `GET /` | Query | None | Retrieves text broadcast items ordered descending chronologically |
| `POST /voice-publish` | Transcription | Multipart Form: `title`, `audio` (WAV Payload) | Executes AI Speech translation and pushes the result to SQL |

---

## 🗄️ Relational Database Layout (Azure SQL — `ScoutDB`)

### `Scouts` Table

* `ScoutID` (INT, PK, Identity): Primary index identity.
* `Name` (VARCHAR(100)): Full name string.
* `TroopNo` (VARCHAR(50)): Associated organizational troop unit indicator.
* `ProfileImageUrl` (VARCHAR(500)): Fully qualified public Azure Blob cloud asset URL reference.
* `Status` (NVARCHAR(20)): Attendance metrics string state (`Present` or `Absent`).
* `CreatedAt` (DATETIME): Default row creation timestamp mapping.

### `Badges` Table

* `BadgeID` (INT, PK, Identity): Master catalog identification key.
* `BadgeName` (NVARCHAR(200)): Title string representation.
* `Description` (NVARCHAR(MAX)): Full badge processing description rules block.
* `Category` (NVARCHAR(100)): Taxonomy tag grouping (e.g., *Milestone*, *Skill*).
* `IconUrl` (VARCHAR(500)): Fallback target resource URL or custom Azure asset file location.

### `ScoutBadges` Table *(Junction / Bridge Mapping Node)*

* `ScoutID` (INT, FK): Relational map link bounding target to `Scouts.ScoutID`.
* `BadgeID` (INT, FK): Relational map link bounding target to `Badges.BadgeID`.

### `Programs` Table

* `ProgramID` (INT, PK, Identity): Unique identity mapping.
* `Name` (NVARCHAR(100)): Training track identifier.
* `AgeGroup` (NVARCHAR(50)): Intended participant operational milestone span.
* `Description` (NVARCHAR(MAX)): Context roadmap text overview.
* `ImageUrl` (VARCHAR(500)): Public Blob path referencing background display images.
* `FileUrl` (VARCHAR(500)): Public Blob path pointing to document handbook PDF assets.
* `Syllabus` (NVARCHAR(MAX)): Stringified JSON structure capturing granular training guidelines.

### `News` Table

* `id` (INT, PK, Identity): Transaction record sequential sequence ID.
* `title` (NVARCHAR(200)): Heading label.
* `content` (NVARCHAR(MAX)): Cloud speech text blocks transcription output string.
* `created_at` (DATETIME): Server timestamp registration on insertion block.

---

## ☁️ Distributed Storage Partitioning Model

All asset vectors are streamed into a singular **`scoutpuls-media`** base bucket container, separated through structured object paths:

```
scoutpuls-media/
├── {timestamp}-{filename}           # Root level - Profile photo assets
├── badges/
│   └── custom-{timestamp}-{file}   # Custom vector badge catalog assets
└── programs/
    ├── covers/{timestamp}-{file}   # Platform syllabus cover graphics
    └── handbooks/{timestamp}-{file} # Downloadable program handbooks (PDF format)

```

---

## 📢 AI Cognitive Processing Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Client as Web Application Dashboard
    participant API as Node.js Server Gateway
    participant Multer as Memory Stream Buffer
    participant Cognitive as Azure Speech-To-Text AI
    participant DB as Azure SQL Database

    Client->>API: POST /api/news/voice-publish (WAV Payload + Metadata)
    API->>Multer: Extends binary data straight into temporary system RAM
    Multer->>API: Extracts operational header parameters (Sample Rate, Channels)
    API->>Cognitive: Instantiates PushStream pipeline containing PCM audio packets
    Cognitive->>API: Streams back asynchronous text token interpretation string
    API->>DB: INSERT INTO News (title, content, created_at)
    DB->>API: Acknowledges query commit sequence
    API->>Client: Emits 201 Response Payload { id, title, content, createdAt }

```

---

## 🛡️ Exception Fault Tolerance Operations

* **State Fault Defenses:** All primary controllers are isolated inside comprehensive `try/catch` wrappers.
* **Relational Server Database Intercepts:** If an active database engine tunnel collapse occurs, controllers switch over to deterministic mock arrays to maintain partial frontend presentation rendering.
* **Object Cloud Intercepts:** If container access profiles mismatch, structural logic defaults assets cleanly to systemic placeholder path layouts.
* **Global Catch Layer:** Uncaught exceptions are piped through a custom error handling middleware mounted at the tail of the `server.js` orchestration layout.

---

## 📄 License

This system core is open-source software distributed freely for educational validation, academic research portfolios, and collaborative testing.

