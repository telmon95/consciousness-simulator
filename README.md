# Consciousness Simulator

**"What if thoughts were alive… and you could watch them form?"**

A living universe of thoughts floating in space. Each node represents an idea, memory, feeling, question, or belief. Watch them drift, merge, repel, evolve, fade, and mutate over time.

## 🌌 What You'll Experience

- **Living thoughts** that move and interact in 3D space
- **Emotional forces** that attract similar thoughts and repel conflicting ones
- **Emergent patterns** that form naturally over time
- **Thought merging** when similar ideas come together
- **Natural decay** as thoughts fade away
- **Continuous evolution** as new thoughts spawn
- **Interactive timeline** - social media-style feed of your thought sessions
- **Shareable sessions** - share your consciousness with others

## 🚀 Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## 🧑‍💻 Tech Stack

- **Next.js 14** - React framework with App Router
- **Three.js** - 3D rendering and WebGL
- **TypeScript** - Type safety throughout
- **Tailwind CSS** - Modern styling
- **Custom Physics Engine** - Force-based simulation

## 🎮 Core Mechanics

Each thought has:
- **Emotions**: curiosity, fear, joy (0-1 values)
- **Energy**: affects size and influence
- **Lifespan**: decreases over time
- **Position & Velocity**: 3D physics

**Forces**:
- **Emotional Gravity**: Similar thoughts attract
- **Conflict Repulsion**: Conflicting thoughts repel
- **Entropy Decay**: Thoughts fade over time
- **Mutation**: Random evolution

## 🎯 Features

### Interactive 3D Visualization
- Hover over thoughts to see details
- Click to select and boost energy
- Double-click to merge nearby thoughts
- Drag to rotate camera, scroll to zoom

### Thought Management
- Add your own thoughts with custom emotions
- View similar thoughts in an expanded tooltip
- Track thought connections and relationships
- Watch thoughts evolve in real-time

### Timeline & Sessions
- Social media-style timeline of your thought sessions
- View session statistics and emotional profiles
- Share sessions with shareable links
- Export/import sessions
- CRUD operations for sessions

### Keyboard Shortcuts
- **H** - Toggle keyboard shortcuts help
- **C** - Toggle controls panel
- **ESC** - Deselect thought
- **R** - Reset camera
- **+** - Add random thought

## 📁 Project Structure

```
consciousness-simulator/
├── app/                 # Next.js app directory
│   ├── page.tsx         # Main page
│   ├── layout.tsx       # Root layout
│   └── share/           # Share page for public sessions
├── components/          # React components
│   ├── ConsciousnessSimulator.tsx  # Main 3D simulator
│   ├── ThoughtInput.tsx            # Add thought form
│   └── TimelineView.tsx            # Timeline/sessions view
├── lib/                 # Utility libraries
│   ├── physics.ts      # Physics engine
│   ├── thoughtFactory.ts
│   ├── sessionManager.ts
│   └── security.ts
├── types/               # TypeScript types
└── public/              # Static assets
```

## 🔒 Security Features

- Input validation and sanitization
- Secure ID generation
- XSS protection
- HTTP security headers
- Rate limiting

## 🎨 Customization

### Adjust Physics Parameters

Edit `lib/physics.ts` to tweak:
- Emotional gravity strength
- Conflict repulsion force
- Mutation rate
- Memory decay rate

### Add New Thought Types

Edit `lib/thoughtFactory.ts` to add more sample thoughts or customize thought creation.

### Styling

The app uses Tailwind CSS. Customize colors and styles in:
- `app/globals.css` - Global styles and animations
- Component files - Inline Tailwind classes

## 🚢 Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

MIT License - feel free to use this for personal or commercial projects.

## 🙏 Acknowledgments

- Three.js for amazing 3D capabilities
- Next.js for the excellent framework
- The open-source community

---

*"I didn't expect this to make me feel something."* - That's the goal.
