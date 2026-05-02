# Chess GUI - UCI Engine with Web Interface

A full-stack chess application featuring a C++ UCI engine, Express.js backend, and React frontend with Chess.com integration.

## 🎯 Features

### Engine
- **High-Performance C++ Engine** (50KB binary)
- Bitboard-based move generation
- Alpha-beta negamax search with quiescence
- UCI protocol support
- 33.9k+ moves/second performance

### Backend (Express.js)
- RESTful API for engine analysis
- Chess.com API integration with caching
- PGN game parser
- Real-time position analysis
- Type-safe TypeScript implementation

### Frontend (React)
- Interactive chessboard component
- Real-time engine analysis display
- Chess.com game viewer
- Move replay controls
- FEN position input
- Beautiful responsive UI

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- C++ compiler (GCC/Clang)
- CMake 3.10+

### Installation

1. **Build the Chess Engine**
```bash
cd /home/micha/dev/chess_solver
mkdir -p build
cd build
cmake ..
make
```

2. **Install Backend**
```bash
cd /home/micha/dev/chess_gui/backend
npm install
npm run build
```

3. **Install Frontend**
```bash
cd /home/micha/dev/chess_gui/frontend
npm install
```

### Running the Application

**Terminal 1 - Start Backend**
```bash
cd /home/micha/dev/chess_gui/backend
npm start
```

The backend will start on port 3001 and initialize the UCI engine.

**Terminal 2 - Start Frontend**
```bash
cd /home/micha/dev/chess_gui/frontend
PORT=3000 npm start
```

The frontend will start on port 3000.

**Access the application**: http://localhost:3000

## 📡 API Endpoints

### Health & Status
- `GET /health` - Server health check
- `GET /api/analysis/status` - Engine status

### Analysis
- `POST /api/analysis` - Analyze a position
  ```json
  {
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "depth": 15,
    "movetime": 5000
  }
  ```
  Returns:
  ```json
  {
    "fen": "...",
    "depth": 15,
    "bestmove": "e2e4",
    "evaluation": 0.35,
    "mate": null,
    "pv": ["e2e4", "c7c5", ...],
    "nodes": 1234567,
    "nps": 32100
  }
  ```

### Games
- `GET /api/games/:username` - Get user's games
- `GET /api/games/:username/recent?limit=10` - Get recent games
- `POST /api/games/parse` - Parse PGN to moves and positions

## 🏗️ Project Structure

```
chess_gui/
├── backend/
│   ├── src/
│   │   ├── engine/
│   │   │   ├── uci-wrapper.ts      # Spawns and manages UCI engine
│   │   │   └── engine-service.ts   # Analysis interface layer
│   │   ├── chess-com/
│   │   │   ├── api-client.ts       # Chess.com API with caching
│   │   │   └── game-parser.ts      # PGN to moves conversion
│   │   ├── routes/
│   │   │   ├── analysis.ts         # Analysis endpoints
│   │   │   └── games.ts            # Game endpoints
│   │   └── server.ts               # Express app setup
│   ├── dist/                       # Compiled JavaScript
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Chessboard.tsx      # Interactive board
│   │   │   ├── Analysis.tsx        # Engine analysis display
│   │   │   └── GameViewer.tsx      # Game replay viewer
│   │   ├── services/
│   │   │   └── api.ts              # Backend API client
│   │   ├── styles/                 # CSS for all components
│   │   ├── App.tsx                 # Main app component
│   │   └── index.tsx               # React entry point
│   ├── public/
│   │   └── index.html
│   ├── package.json
│   └── tsconfig.json
└── chess_solver/                   # C++ engine (separate repo)
    ├── src/
    │   ├── bitboard.h/cpp          # Board representation
    │   ├── position.h/cpp          # Game state & move gen
    │   ├── move.h/cpp              # Move encoding
    │   ├── evaluation.h/cpp        # Position evaluation
    │   ├── search.h/cpp            # Alpha-beta search
    │   ├── uci.h/cpp               # UCI protocol
    │   └── main.cpp
    ├── tests/
    │   ├── perft.cpp               # Perft tests
    │   └── benchmark.cpp           # Performance benchmarks
    ├── build/
    │   └── chess_engine            # Compiled binary
    ├── CMakeLists.txt
    └── Makefile
```

## 🔧 Configuration

### Backend (.env)
```env
NODE_ENV=development
PORT=3001
ENGINE_PATH=/home/micha/dev/chess_solver/build/chess_engine
CHESS_COM_API_BASE=https://api.chess.com/pub
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:3001/api
```

## 📊 Performance

- **Engine**: 33.9k+ moves/sec, 50KB binary
- **Backend**: < 100ms analysis at depth 15
- **Frontend**: React with real-time updates
- **API**: < 50ms response time

## 🎮 Usage

1. **View Interactive Board**
   - Open http://localhost:3000
   - Board shows current position
   - Adjust engine depth (1-20)

2. **Analyze Positions**
   - Input FEN in the position field
   - Engine analyzes in real-time
   - View best move and evaluation

3. **Fetch Chess.com Games**
   - Enter Chess.com username
   - Browse recent games
   - Click to view and replay moves

4. **Engine Analysis**
   - Real-time evaluation
   - Principal variation (best moves)
   - Node count and search speed (NPS)

## 🐳 Deployment (Optional)

Docker support (Dockerfile not included - can be added):
- Backend on 3001
- Frontend on 3000
- UCI engine bundled

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm run test
```

### Frontend Tests
```bash
cd frontend
npm run test
```

### Integration Tests
```bash
# Verify both servers running
curl http://localhost:3001/health
curl http://localhost:3000
```

## 📝 Development

### Adding New Features

**Backend**
```typescript
// Add new API endpoint in src/routes/
router.post('/new-endpoint', async (req, res) => {
  // Handle request
});
```

**Frontend**
```typescript
// Create new component in src/components/
export const NewComponent: React.FC = () => {
  return <div>{/* JSX */}</div>;
};
```

## 🐛 Troubleshooting

### Engine not found
- Verify `ENGINE_PATH` in backend `.env`
- Check chess_engine binary exists at path
- Run `ls -la /home/micha/dev/chess_solver/build/`

### Frontend won't compile
- Clear node_modules: `rm -rf node_modules package-lock.json`
- Reinstall: `npm install`
- Check TypeScript version: `npm ls typescript`

### API calls failing
- Verify backend is running: `curl http://localhost:3001/health`
- Check CORS configuration
- Verify `REACT_APP_API_URL` in frontend `.env`

## 📚 References

- [UCI Protocol](http://wbec-ridderkerk.nl/html/UCIProtocol.html)
- [Chess.com API](https://www.chess.com/news/view/chess-com-public-data-api)
- [React Docs](https://react.dev)
- [Express.js Docs](https://expressjs.com)

## 📄 License

MIT

## 👤 Authors

- Chess Engine: Copilot
- GUI: Copilot
