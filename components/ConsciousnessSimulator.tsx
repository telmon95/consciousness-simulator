'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Thought } from '@/types/thought';
import { PhysicsEngine } from '@/lib/physics';
import { createRandomThought, createThought } from '@/lib/thoughtFactory';
import { SessionManager } from '@/lib/sessionManager';
import { ThoughtSession, Connection } from '@/types/session';
import { generateSecureId } from '@/lib/security';
import ThoughtInput from '@/components/ThoughtInput';
import { findSimilarThoughts, SimilarThought } from '@/lib/thoughtSimilarity';

interface ConsciousnessSimulatorProps {
  sessionId?: string; // Optional: load specific session
  readOnly?: boolean; // For shared sessions
}

export default function ConsciousnessSimulator({ sessionId, readOnly = false }: ConsciousnessSimulatorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const raycasterRef = useRef<THREE.Raycaster | null>(null);
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [currentSession, setCurrentSession] = useState<ThoughtSession | null>(null);
  const [hoveredThought, setHoveredThought] = useState<Thought | null>(null);
  const [similarThoughts, setSimilarThoughts] = useState<SimilarThought[]>([]);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [showControls, setShowControls] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedTooltip, setExpandedTooltip] = useState(false);
  const [selectedThought, setSelectedThought] = useState<Thought | null>(null);
  const [clickEffect, setClickEffect] = useState<{ x: number; y: number } | null>(null);
  const [pulseThought, setPulseThought] = useState<string | null>(null);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  
  const thoughtsRef = useRef<Thought[]>([]);
  const physicsEngineRef = useRef<PhysicsEngine | null>(null);
  const meshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const connectionsRef = useRef<THREE.Line[]>([]);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const saveIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveRef = useRef<number>(0);
  const clickParticlesRef = useRef<THREE.Points[]>([]);
  const selectedThoughtRef = useRef<Thought | null>(null);
  const pulseThoughtRef = useRef<string | null>(null);
  const hoveredThoughtRef = useRef<Thought | null>(null);

  // Initialize or load session
  useEffect(() => {
    let session: ThoughtSession | null = null;

    if (sessionId) {
      // Load specific session
      session = SessionManager.getSession(sessionId);
      if (!session) {
        console.error('Session not found');
        return;
      }
    } else {
      // Get or create current session
      session = SessionManager.getCurrentSession();
      if (!session) {
        session = SessionManager.createSession();
        SessionManager.saveSession(session);
      }
    }

    setCurrentSession(session);
    if (session.thoughts.length > 0) {
      thoughtsRef.current = session.thoughts;
      console.log('Loaded', session.thoughts.length, 'thoughts from session');
    } else {
      // Create initial thoughts if session is empty
      const initialThoughts: Thought[] = [];
      for (let i = 0; i < 10; i++) {
        const thought = createRandomThought(generateSecureId('thought'));
        thought.sessionId = session!.id;
        initialThoughts.push(thought);
      }
      thoughtsRef.current = initialThoughts;
      session.thoughts = initialThoughts;
      if (!readOnly) {
        SessionManager.saveSession(session);
      }
      console.log('Created', initialThoughts.length, 'initial thoughts');
    }
    
    setThoughts(thoughtsRef.current);

    // Auto-save every 10 seconds
    if (!readOnly) {
      saveIntervalRef.current = setInterval(() => {
        saveSession();
      }, 10000);
    }

    return () => {
      if (saveIntervalRef.current) {
        clearInterval(saveIntervalRef.current);
      }
      // Final save on unmount
      if (!readOnly && currentSession) {
        saveSession();
      }
    };
  }, [sessionId, readOnly]);

  const saveSession = useCallback(() => {
    if (!currentSession || readOnly || isSaving) return;

    const now = Date.now();
    // Throttle saves to max once per second
    if (now - lastSaveRef.current < 1000) return;
    lastSaveRef.current = now;

    setIsSaving(true);
    try {
      const session: ThoughtSession = {
        ...currentSession,
        thoughts: thoughtsRef.current,
        updatedAt: Date.now(),
      };
      
      SessionManager.saveSession(session);
      setCurrentSession(session);
    } catch (error) {
      console.error('Error saving session:', error);
    } finally {
      setIsSaving(false);
    }
  }, [currentSession, readOnly]);

  const handleAddThought = useCallback((text: string, emotion: { curiosity: number; fear: number; joy: number }) => {
    if (!currentSession || readOnly) return;

    const newThought = createThought(text, emotion);
    newThought.sessionId = currentSession.id;
    
    setThoughts(prev => {
      const updated = [...prev, newThought];
      thoughtsRef.current = updated;
      saveSession();
      return updated;
    });
  }, [currentSession, readOnly, saveSession]);

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;

    // Create scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000011);
    sceneRef.current = scene;

    // Create camera
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 15;
    camera.position.y = 5;
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Create renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Create orbit controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 5;
    controls.maxDistance = 50;
    controlsRef.current = controls;

    // Create raycaster for mouse interaction
    raycasterRef.current = new THREE.Raycaster();

    // Initialize physics
    physicsEngineRef.current = new PhysicsEngine();

    // Handle resize
    const handleResize = () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Handle mouse move for hover
  const handleMouseMove = useCallback((event: MouseEvent) => {
    if (!cameraRef.current || !raycasterRef.current || !tooltipRef.current) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    const meshArray = Array.from(meshesRef.current.values());
    
    if (meshArray.length === 0) {
      setHoveredThought(null);
      return;
    }

    const intersects = raycasterRef.current.intersectObjects(meshArray);

    if (intersects.length > 0) {
      const mesh = intersects[0].object as THREE.Mesh;
      const thoughtId = mesh.userData.thoughtId;
      const thought = thoughtsRef.current.find(t => t.id === thoughtId);
      
      if (thought) {
        setHoveredThought(thought);
        hoveredThoughtRef.current = thought;
        setTooltipPosition({ x: event.clientX + 15, y: event.clientY + 15 });
        
        // Find similar thoughts
        const similar = findSimilarThoughts(thought, thoughtsRef.current, 6);
        setSimilarThoughts(similar);
        
        // Visual feedback - make hovered mesh more interactive
        const hoveredMesh = meshesRef.current.get(thought.id);
        if (hoveredMesh) {
          // Store hover state for animation loop
          hoveredMesh.userData.isHovered = true;
        }
      } else {
        setHoveredThought(null);
        hoveredThoughtRef.current = null;
        setSimilarThoughts([]);
        
        // Clear hover state from all meshes
        meshesRef.current.forEach((mesh) => {
          mesh.userData.isHovered = false;
        });
      }
    } else {
      setHoveredThought(null);
      hoveredThoughtRef.current = null;
      setSimilarThoughts([]);
    }
  }, []);

  // Handle click interactions
  const handleClick = useCallback((event: MouseEvent) => {
    if (!cameraRef.current || !raycasterRef.current || !sceneRef.current || readOnly) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    const meshArray = Array.from(meshesRef.current.values());
    const intersects = raycasterRef.current.intersectObjects(meshArray);

    // Visual click effect
    setClickEffect({ x: event.clientX, y: event.clientY });
    setTimeout(() => setClickEffect(null), 300);

    if (intersects.length > 0) {
      // Clicked on a thought bubble
      const mesh = intersects[0].object as THREE.Mesh;
      const thoughtId = mesh.userData.thoughtId;
      const thought = thoughtsRef.current.find(t => t.id === thoughtId);
      
      if (thought) {
        setSelectedThought(thought);
        selectedThoughtRef.current = thought;
        setPulseThought(thoughtId);
        pulseThoughtRef.current = thoughtId;
        setTimeout(() => {
          setPulseThought(null);
          pulseThoughtRef.current = null;
        }, 1000);
        
        // Boost energy on click
        thought.energy = Math.min(1, thought.energy + 0.2);
        
        // Create particle effect
        createClickParticles(sceneRef.current, mesh.position);
      }
    } else {
      // Clicked on empty space - could add thought at position
      setSelectedThought(null);
    }
  }, [readOnly]);

  // Handle double-click to merge nearby thoughts
  const handleDoubleClick = useCallback((event: MouseEvent) => {
    if (!cameraRef.current || !raycasterRef.current || readOnly) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    const meshArray = Array.from(meshesRef.current.values());
    const intersects = raycasterRef.current.intersectObjects(meshArray);

    if (intersects.length > 0) {
      const mesh = intersects[0].object as THREE.Mesh;
      const thoughtId = mesh.userData.thoughtId;
      const clickedThought = thoughtsRef.current.find(t => t.id === thoughtId);
      
      if (clickedThought) {
        // Find nearest thought to merge
        const nearby = thoughtsRef.current
          .filter(t => t.id !== thoughtId && t.lifespan > 0)
          .map(t => ({
            thought: t,
            distance: Math.sqrt(
              Math.pow(t.position[0] - clickedThought.position[0], 2) +
              Math.pow(t.position[1] - clickedThought.position[1], 2) +
              Math.pow(t.position[2] - clickedThought.position[2], 2)
            )
          }))
          .sort((a, b) => a.distance - b.distance)[0];
        
        if (nearby && nearby.distance < 2) {
          const merged = physicsEngineRef.current?.mergeThoughts(clickedThought, nearby.thought);
          if (merged) {
            merged.sessionId = currentSession?.id;
            setThoughts(prev => {
              const filtered = prev.filter(t => t.id !== clickedThought.id && t.id !== nearby.thought.id);
              return [...filtered, merged];
            });
            thoughtsRef.current = [...thoughtsRef.current.filter(t => t.id !== clickedThought.id && t.id !== nearby.thought.id), merged];
          }
        }
      }
    }
  }, [readOnly, currentSession]);

  // Create particle effect on click
  const createClickParticles = useCallback((scene: THREE.Scene, position: THREE.Vector3) => {
    const particleCount = 20;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = position.x + (Math.random() - 0.5) * 0.5;
      positions[i + 1] = position.y + (Math.random() - 0.5) * 0.5;
      positions[i + 2] = position.z + (Math.random() - 0.5) * 0.5;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xffff00,
      size: 0.1,
      transparent: true,
      opacity: 1,
    });
    
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);
    clickParticlesRef.current.push(particles);
    
    // Animate and remove particles
    let frame = 0;
    const animateParticles = () => {
      frame++;
      const positions = geometry.attributes.position.array as Float32Array;
      
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] += (Math.random() - 0.5) * 0.02;
        positions[i + 1] += (Math.random() - 0.5) * 0.02;
        positions[i + 2] += (Math.random() - 0.5) * 0.02;
      }
      
      geometry.attributes.position.needsUpdate = true;
      material.opacity = Math.max(0, 1 - frame / 30);
      
      if (frame < 30) {
        requestAnimationFrame(animateParticles);
      } else {
        scene.remove(particles);
        geometry.dispose();
        material.dispose();
        clickParticlesRef.current = clickParticlesRef.current.filter(p => p !== particles);
      }
    };
    
    animateParticles();
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return; // Don't interfere with input fields
      }

      switch (event.key.toLowerCase()) {
        case 'h':
          setShowKeyboardShortcuts(!showKeyboardShortcuts);
          break;
        case 'c':
          setShowControls(!showControls);
          break;
        case 'escape':
          setSelectedThought(null);
          setHoveredThought(null);
          break;
        case 'r':
          // Reset camera
          if (cameraRef.current && controlsRef.current) {
            controlsRef.current.reset();
          }
          break;
        case '+':
        case '=':
          // Add random thought
          if (!readOnly && currentSession) {
            const newThought = createRandomThought(generateSecureId('thought'));
            newThought.sessionId = currentSession.id;
            setThoughts(prev => [...prev, newThought]);
            thoughtsRef.current = [...thoughtsRef.current, newThought];
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showControls, showKeyboardShortcuts, readOnly, currentSession]);

  // Set up mouse event listeners
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMove = (e: MouseEvent) => handleMouseMove(e);
    const handleClickEvent = (e: MouseEvent) => handleClick(e);
    const handleDoubleClickEvent = (e: MouseEvent) => handleDoubleClick(e);
    
    container.addEventListener('mousemove', handleMove);
    container.addEventListener('click', handleClickEvent);
    container.addEventListener('dblclick', handleDoubleClickEvent);

    return () => {
      container.removeEventListener('mousemove', handleMove);
      container.removeEventListener('click', handleClickEvent);
      container.removeEventListener('dblclick', handleDoubleClickEvent);
    };
  }, [handleMouseMove, handleClick, handleDoubleClick]);

  // Update meshes when thoughts change
  useEffect(() => {
    if (!sceneRef.current) {
      return;
    }

    const scene = sceneRef.current;
    const meshes = meshesRef.current;

    // Remove old meshes that no longer exist in thoughts
    const thoughtIds = new Set(thoughts.map(t => t.id));
    const toRemove: string[] = [];
    
    meshes.forEach((mesh, id) => {
      if (!thoughtIds.has(id)) {
        // Clean up outline if it exists
        if (mesh.userData.outline) {
          scene.remove(mesh.userData.outline);
          mesh.userData.outline.geometry.dispose();
          if (mesh.userData.outline.material instanceof THREE.Material) {
            mesh.userData.outline.material.dispose();
          }
        }
        scene.remove(mesh);
        mesh.geometry.dispose();
        if (mesh.material instanceof THREE.Material) {
          mesh.material.dispose();
        }
        toRemove.push(id);
      }
    });
    
    toRemove.forEach(id => meshes.delete(id));

    // Create or update meshes for each thought
    thoughts.forEach((thought) => {
      if (thought.lifespan <= 0 || thought.energy <= 0) {
        // Remove mesh if thought is dead
        const existingMesh = meshes.get(thought.id);
        if (existingMesh) {
          // Clean up outline
          if (existingMesh.userData.outline) {
            scene.remove(existingMesh.userData.outline);
            existingMesh.userData.outline.geometry.dispose();
            if (existingMesh.userData.outline.material instanceof THREE.Material) {
              existingMesh.userData.outline.material.dispose();
            }
          }
          scene.remove(existingMesh);
          existingMesh.geometry.dispose();
          if (existingMesh.material instanceof THREE.Material) {
            existingMesh.material.dispose();
          }
          meshes.delete(thought.id);
        }
        return;
      }

      // Check if mesh already exists
      let mesh = meshes.get(thought.id);
      
      if (!mesh) {
        // Create new mesh
        const size = 0.2 + thought.energy * 0.3;
        const geometry = new THREE.SphereGeometry(size, 16, 16);
        
        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(thought.color[0], thought.color[1], thought.color[2]),
          emissive: new THREE.Color(thought.color[0] * 0.8, thought.color[1] * 0.8, thought.color[2] * 0.8),
          emissiveIntensity: thought.energy * 1.5,
          metalness: 0.4,
          roughness: 0.6,
          transparent: true,
          opacity: thought.lifespan * 0.8 + 0.2,
        });

        mesh = new THREE.Mesh(geometry, material);
        mesh.userData.thoughtId = thought.id;
        mesh.userData.originalScale = 1;
        mesh.userData.hoverScale = 1.2;
        mesh.userData.clickScale = 1.3;
        mesh.userData.isInteractive = true;
        
        // Add outline effect for better visibility
        const outlineGeometry = new THREE.SphereGeometry(size + 0.05, 16, 16);
        const outlineMaterial = new THREE.MeshBasicMaterial({
          color: new THREE.Color(thought.color[0], thought.color[1], thought.color[2]),
          side: THREE.BackSide,
          transparent: true,
          opacity: 0.3,
        });
        const outline = new THREE.Mesh(outlineGeometry, outlineMaterial);
        outline.scale.setScalar(1.1);
        mesh.add(outline);
        mesh.userData.outline = outline;
        
        scene.add(mesh);
        meshes.set(thought.id, mesh);
      }
      
      // Update mesh position and properties
      mesh.position.set(thought.position[0], thought.position[1], thought.position[2]);
      
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        mesh.material.opacity = thought.lifespan * 0.8 + 0.2;
        mesh.material.emissiveIntensity = thought.energy * 1.5;
        
        // Update size if energy changed significantly
        const newSize = 0.2 + thought.energy * 0.3;
        const currentSize = (mesh.geometry as THREE.SphereGeometry).parameters.radius;
        if (Math.abs(newSize - currentSize) > 0.05) {
          mesh.geometry.dispose();
          mesh.geometry = new THREE.SphereGeometry(newSize, 16, 16);
        }
      }
    });
  }, [thoughts]);

  // Animation loop
  useEffect(() => {
    if (!sceneRef.current || !rendererRef.current || !cameraRef.current || !physicsEngineRef.current || !controlsRef.current) {
      console.log('Scene not ready:', {
        scene: !!sceneRef.current,
        renderer: !!rendererRef.current,
        camera: !!cameraRef.current,
        physics: !!physicsEngineRef.current,
        controls: !!controlsRef.current
      });
      return;
    }

    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const physics = physicsEngineRef.current;
    const meshes = meshesRef.current;

    // Add enhanced lighting (always ensure lights exist)
    const existingLights = scene.children.filter(c => c instanceof THREE.Light);
    if (existingLights.length === 0) {
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
      scene.add(ambientLight);
      
      const pointLight1 = new THREE.PointLight(0xffffff, 1.2, 100);
      pointLight1.position.set(10, 10, 10);
      scene.add(pointLight1);
      
      const pointLight2 = new THREE.PointLight(0x4444ff, 0.6, 100);
      pointLight2.position.set(-10, -10, -10);
      scene.add(pointLight2);

      const pointLight3 = new THREE.PointLight(0xff4444, 0.4, 100);
      pointLight3.position.set(0, 10, -10);
      scene.add(pointLight3);
      
      console.log('Lights added to scene');
    }
    
    console.log('Animation loop starting. Initial thoughts:', thoughtsRef.current.length);

    let lastTime = performance.now();
    const connections: Connection[] = [];

    const animate = (currentTime: number) => {
      const deltaTime = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      // Update controls
      controls.update();

      // Get current thoughts from ref
      const currentThoughts = thoughtsRef.current;
      const updatedThoughts = currentThoughts.map(t => ({
        ...t,
        position: [...t.position] as [number, number, number],
        velocity: [...t.velocity] as [number, number, number],
        emotion: { ...t.emotion },
      }));
      
      // Apply forces and decay
      updatedThoughts.forEach((thought) => {
        physics.applyForces(thought, updatedThoughts, deltaTime);
        physics.applyDecay(thought, deltaTime);
        physics.mutate(thought, deltaTime);
      });

      // Check for merges
      const toMerge: Set<string> = new Set();
      const mergedThoughts: Thought[] = [];
      
      for (let i = 0; i < updatedThoughts.length; i++) {
        if (toMerge.has(updatedThoughts[i].id)) continue;
        
        for (let j = i + 1; j < updatedThoughts.length; j++) {
          if (toMerge.has(updatedThoughts[j].id)) continue;
          
          if (physics.shouldMerge(updatedThoughts[i], updatedThoughts[j])) {
            const merged = physics.mergeThoughts(updatedThoughts[i], updatedThoughts[j]);
            merged.sessionId = currentSession?.id;
            mergedThoughts.push(merged);
            toMerge.add(updatedThoughts[i].id);
            toMerge.add(updatedThoughts[j].id);
            break;
          }
        }
      }

      // Remove merged thoughts and add new merged ones
      let filtered = updatedThoughts.filter(t => !toMerge.has(t.id));
      filtered = [...filtered, ...mergedThoughts];

      // Remove dead thoughts
      filtered = filtered.filter(t => t.lifespan > 0 && t.energy > 0.01);

      // Occasionally spawn new thoughts (only if not read-only and session exists)
      if (!readOnly && currentSession && Math.random() < 0.005 && filtered.length < 30) {
        const newThought = createRandomThought(generateSecureId('thought'));
        newThought.sessionId = currentSession.id;
        filtered.push(newThought);
      }

      // Update ref and state
      thoughtsRef.current = filtered;
      setThoughts(filtered);

      // Track connections for snapshot
      connections.length = 0;
      for (let i = 0; i < filtered.length; i++) {
        for (let j = i + 1; j < filtered.length; j++) {
          const a = filtered[i];
          const b = filtered[j];
          
          const similarity = 
            Math.abs(a.emotion.curiosity - b.emotion.curiosity) +
            Math.abs(a.emotion.fear - b.emotion.fear) +
            Math.abs(a.emotion.joy - b.emotion.joy);
          const avgSimilarity = 1 - (similarity / 3);
          
          const dist = Math.sqrt(
            Math.pow(a.position[0] - b.position[0], 2) +
            Math.pow(a.position[1] - b.position[1], 2) +
            Math.pow(a.position[2] - b.position[2], 2)
          );
          
          if (avgSimilarity > 0.7 && dist < 5) {
            connections.push({
              from: a.id,
              to: b.id,
              strength: avgSimilarity,
              timestamp: Date.now(),
            });
          }
        }
      }

      // Update mesh positions with enhanced interactive effects
      meshes.forEach((mesh, id) => {
        const thought = filtered.find(t => t.id === id);
        if (thought && thought.lifespan > 0) {
          // Base position from physics
          const baseY = thought.position[1];
          
          // Add floating animation offset
          const floatOffset = Math.sin(currentTime * 0.002 + id.charCodeAt(0) * 0.1) * 0.1;
          mesh.position.set(
            thought.position[0], 
            baseY + floatOffset, 
            thought.position[2]
          );
          
          // Enhanced interactive effects
          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material.opacity = thought.lifespan * 0.8 + 0.2;
            
            const isPulsed = pulseThoughtRef.current === id || selectedThoughtRef.current?.id === id;
            const isHovered = hoveredThoughtRef.current?.id === id;
            
            // Dynamic scaling and effects based on interaction state
            let targetScale = 1;
            let targetEmissive = thought.energy * 1.5;
            let rotationSpeed = 0.001;
            
            if (isPulsed) {
              // Strong pulsing animation for selected thoughts
              const pulse = Math.sin(currentTime * 0.015) * 0.4 + 0.6;
              targetScale = 1 + pulse * 0.3;
              targetEmissive = thought.energy * 2.5 * (1 + pulse * 0.5);
              rotationSpeed = 0.02;
              
              // Rotate selected thoughts
              mesh.rotation.x += rotationSpeed;
              mesh.rotation.y += rotationSpeed;
            } else if (isHovered) {
              // Hover effect - scale up and brighten significantly
              targetScale = 1.3;
              targetEmissive = thought.energy * 3;
              rotationSpeed = 0.01;
              
              // Gentle rotation on hover
              mesh.rotation.y += rotationSpeed;
            } else {
              // Gentle floating animation for all thoughts
              const float = Math.sin(currentTime * 0.002 + id.charCodeAt(0)) * 0.05;
              targetScale = 1 + float;
              mesh.rotation.y += rotationSpeed;
            }
            
            // Smooth scale transition
            const currentScale = mesh.scale.x;
            const scaleDiff = targetScale - currentScale;
            mesh.scale.setScalar(Math.max(0.5, currentScale + scaleDiff * 0.15));
            
            // Update emissive intensity with smooth transition
            const currentEmissive = mesh.material.emissiveIntensity;
            const emissiveDiff = targetEmissive - currentEmissive;
            mesh.material.emissiveIntensity = currentEmissive + emissiveDiff * 0.1;
            
            // Update outline visibility based on interaction
            if (mesh.userData.outline) {
              const outline = mesh.userData.outline;
              if (isPulsed || isHovered) {
                outline.material.opacity = Math.min(1, 0.3 + (isPulsed ? 0.4 : 0.2));
                outline.scale.setScalar(1.2);
              } else {
                outline.material.opacity = 0.15;
                outline.scale.setScalar(1.05);
              }
            }
            
            // Color shift on interaction - make colors more vibrant
            if (isPulsed || isHovered) {
              const intensity = isPulsed ? 1.4 : 1.15;
              mesh.material.color.setRGB(
                Math.min(1, thought.color[0] * intensity),
                Math.min(1, thought.color[1] * intensity),
                Math.min(1, thought.color[2] * intensity)
              );
            } else {
              mesh.material.color.setRGB(thought.color[0], thought.color[1], thought.color[2]);
            }
          }
        } else {
          // Remove dead meshes
          if (mesh.userData.outline) {
            scene.remove(mesh.userData.outline);
            mesh.userData.outline.geometry.dispose();
            mesh.userData.outline.material.dispose();
          }
          scene.remove(mesh);
          mesh.geometry.dispose();
          if (mesh.material instanceof THREE.Material) {
            mesh.material.dispose();
          }
          meshes.delete(id);
        }
      });

      // Draw connection lines between related thoughts
      const connectionLines = connectionsRef.current;
      
      // Remove old connections
      connectionLines.forEach(line => {
        scene.remove(line);
        line.geometry.dispose();
        if (line.material instanceof THREE.Material) {
          line.material.dispose();
        }
      });
      connectionLines.length = 0;

      // Create new connections
      for (const conn of connections) {
        const a = filtered.find(t => t.id === conn.from);
        const b = filtered.find(t => t.id === conn.to);
        
        if (!a || !b) continue;
        
        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(a.position[0], a.position[1], a.position[2]),
          new THREE.Vector3(b.position[0], b.position[1], b.position[2]),
        ]);
        
        const material = new THREE.LineBasicMaterial({
          color: new THREE.Color(
            (a.color[0] + b.color[0]) / 2,
            (a.color[1] + b.color[1]) / 2,
            (a.color[2] + b.color[2]) / 2
          ),
          transparent: true,
          opacity: conn.strength * 0.3 * (a.energy + b.energy) / 2,
          linewidth: 1,
        });
        
        const line = new THREE.Line(geometry, material);
        scene.add(line);
        connectionLines.push(line);
      }

      // Auto-save snapshot every 30 seconds
      if (!readOnly && currentSession && connections.length > 0) {
        const now = Date.now();
        if (!currentSession.snapshot || now - currentSession.snapshot.timestamp > 30000) {
          SessionManager.createSnapshot(currentSession.id, connections);
        }
      }

      renderer.render(scene, camera);
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [currentSession, readOnly]);

  const handleShare = useCallback(() => {
    if (!currentSession) return;
    try {
      const shareLink = SessionManager.generateShareLink(currentSession.id);
      navigator.clipboard.writeText(shareLink);
      alert('Share link copied to clipboard!');
    } catch (error) {
      console.error('Error generating share link:', error);
      alert('Failed to generate share link');
    }
  }, [currentSession]);

  return (
    <>
      <div 
        ref={containerRef} 
        className="fixed inset-0 w-full h-full bg-black"
        style={{ cursor: 'crosshair' }}
      />
      
      {/* Enhanced Tooltip with Similar Thoughts Pool */}
      {hoveredThought && (
        <div
          ref={tooltipRef}
          className="fixed pointer-events-auto z-[60] text-white rounded-2xl border-2 border-yellow-400/60 shadow-[0_0_40px_rgba(250,204,21,0.6)] transition-all duration-300 animate-slide-up backdrop-blur-md"
          style={{ 
            left: `${Math.min(tooltipPosition.x, window.innerWidth - (expandedTooltip ? 620 : 370))}px`,
            top: `${Math.min(tooltipPosition.y, window.innerHeight - 200)}px`,
            display: 'block',
            opacity: 1,
            visibility: 'visible',
            width: expandedTooltip ? '600px' : '350px',
            maxHeight: expandedTooltip ? '70vh' : '500px',
            overflowY: 'auto',
            backgroundColor: '#0f0f0f'
          }}
          onMouseEnter={() => setExpandedTooltip(true)}
          onMouseLeave={() => {
            setExpandedTooltip(false);
          }}
        >
          {/* Main Thought */}
          <div className="p-5 border-b-2 border-yellow-400/30 bg-gradient-to-r from-yellow-400/5 to-transparent">
            <div className="font-bold mb-4 text-yellow-300 text-lg leading-relaxed">
              {hoveredThought.text}
            </div>
            <div className="text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-green-300">Curiosity:</span>
                <span className="text-yellow-300 font-semibold">{(hoveredThought.emotion.curiosity * 100).toFixed(0)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-red-300">Fear:</span>
                <span className="text-yellow-300 font-semibold">{(hoveredThought.emotion.fear * 100).toFixed(0)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-300">Joy:</span>
                <span className="text-yellow-300 font-semibold">{(hoveredThought.emotion.joy * 100).toFixed(0)}%</span>
              </div>
              <div className="flex justify-between border-t border-yellow-400/30 pt-1.5 mt-1.5">
                <span className="text-green-300">Energy:</span>
                <span className="text-yellow-300 font-semibold">{(hoveredThought.energy * 100).toFixed(0)}%</span>
              </div>
            </div>
          </div>

          {/* Similar Thoughts Pool */}
          {similarThoughts.length > 0 && (
            <div className="p-4">
              <div className="text-sm font-bold text-green-400 mb-3">
                Related Thoughts ({similarThoughts.length})
              </div>
              
              {/* Group by classification */}
              <div className="space-y-4">
                {/* High Similarity */}
                {similarThoughts.filter(st => st.classification === 'high').length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-yellow-400 mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 bg-yellow-400 rounded-full shadow-[0_0_8px_rgba(250,204,21,0.8)]"></span>
                      High Similarity ({similarThoughts.filter(st => st.classification === 'high').length})
                    </div>
                    <div className={`grid gap-2 ${expandedTooltip ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {similarThoughts
                        .filter(st => st.classification === 'high')
                        .map((similar, idx) => (
                          <div
                            key={similar.thought.id}
                            className="bg-yellow-400/10 border-2 border-yellow-400/50 rounded-lg p-3 hover:bg-yellow-400/20 hover:border-yellow-400 transition-all cursor-pointer shadow-[0_0_10px_rgba(250,204,21,0.2)]"
                          >
                            <div className="text-xs text-yellow-200 font-medium mb-2 line-clamp-2">
                              {similar.thought.text}
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="text-xs text-green-300">
                                {(similar.similarity * 100).toFixed(0)}% match
                              </div>
                              <div className="flex gap-1">
                                <div className="text-xs text-yellow-300">
                                  C:{(similar.thought.emotion.curiosity * 100).toFixed(0)}%
                                </div>
                                <div className="text-xs text-red-300">
                                  F:{(similar.thought.emotion.fear * 100).toFixed(0)}%
                                </div>
                                <div className="text-xs text-green-300">
                                  J:{(similar.thought.emotion.joy * 100).toFixed(0)}%
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Medium Similarity */}
                {similarThoughts.filter(st => st.classification === 'medium').length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-green-400 mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-400 rounded-full shadow-[0_0_8px_rgba(74,222,128,0.8)]"></span>
                      Medium Similarity ({similarThoughts.filter(st => st.classification === 'medium').length})
                    </div>
                    <div className={`grid gap-2 ${expandedTooltip ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {similarThoughts
                        .filter(st => st.classification === 'medium')
                        .map((similar, idx) => (
                          <div
                            key={similar.thought.id}
                            className="bg-green-400/10 border-2 border-green-400/50 rounded-lg p-3 hover:bg-green-400/20 hover:border-green-400 transition-all cursor-pointer shadow-[0_0_10px_rgba(74,222,128,0.2)]"
                          >
                            <div className="text-xs text-green-200 font-medium mb-2 line-clamp-2">
                              {similar.thought.text}
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="text-xs text-yellow-300">
                                {(similar.similarity * 100).toFixed(0)}% match
                              </div>
                              <div className="flex gap-1">
                                <div className="text-xs text-yellow-300">
                                  C:{(similar.thought.emotion.curiosity * 100).toFixed(0)}%
                                </div>
                                <div className="text-xs text-red-300">
                                  F:{(similar.thought.emotion.fear * 100).toFixed(0)}%
                                </div>
                                <div className="text-xs text-green-300">
                                  J:{(similar.thought.emotion.joy * 100).toFixed(0)}%
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Low Similarity (if expanded) */}
                {expandedTooltip && similarThoughts.filter(st => st.classification === 'low').length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-gray-400 mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                      Low Similarity ({similarThoughts.filter(st => st.classification === 'low').length})
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {similarThoughts
                        .filter(st => st.classification === 'low')
                        .map((similar, idx) => (
                          <div
                            key={similar.thought.id}
                            className="bg-gray-400/10 border border-gray-400/30 rounded-lg p-2 hover:bg-gray-400/20 transition-colors cursor-pointer"
                          >
                            <div className="text-xs text-gray-300 font-medium mb-1 line-clamp-2">
                              {similar.thought.text}
                            </div>
                            <div className="text-xs text-gray-400">
                              {(similar.similarity * 100).toFixed(0)}% match
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {!expandedTooltip && (
                <div className="text-xs text-yellow-400/70 mt-3 text-center italic">
                  Hover to expand and see more...
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Enhanced Controls Panel - Bottom */}
      <div className="fixed bottom-4 left-4 z-40 animate-slide-up">
        <div className="flex gap-2">
          <button
            onClick={() => setShowControls(!showControls)}
            className="bg-gradient-to-r from-green-400/30 to-green-500/20 text-green-300 px-6 py-3 rounded-xl backdrop-blur-md border-2 border-green-400/60 hover:border-green-400 hover:bg-green-400/40 hover:text-green-200 transition-all duration-300 font-bold text-sm shadow-[0_0_15px_rgba(74,222,128,0.4)] hover:shadow-[0_0_25px_rgba(74,222,128,0.6)] transform hover:scale-105"
            title="Press C to toggle"
          >
            {showControls ? 'Hide' : 'Show'} Controls
          </button>
          <button
            onClick={() => setShowKeyboardShortcuts(!showKeyboardShortcuts)}
            className="bg-gradient-to-r from-yellow-400/30 to-yellow-500/20 text-yellow-300 px-5 py-3 rounded-xl backdrop-blur-md border-2 border-yellow-400/60 hover:border-yellow-400 hover:bg-yellow-400/40 hover:text-yellow-200 transition-all duration-300 font-bold text-sm shadow-[0_0_15px_rgba(250,204,21,0.4)] hover:shadow-[0_0_25px_rgba(250,204,21,0.6)] transform hover:scale-105"
            title="Press H for shortcuts"
          >
            Shortcuts
          </button>
        </div>
        
        {showControls && (
          <div className="mb-3 text-white p-6 rounded-2xl border-2 border-yellow-400/50 text-sm space-y-4 min-w-[280px] shadow-[0_0_30px_rgba(250,204,21,0.4)] animate-slide-up backdrop-blur-md" style={{ backgroundColor: '#0f0f0f' }}>
            <div className="space-y-3">
              <div className="text-sm text-green-400 font-bold">
                Controls
              </div>
              <div className="space-y-1.5 pl-6">
                <div className="text-xs text-yellow-200/90 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></span>
                  Drag to rotate camera
                </div>
                <div className="text-xs text-yellow-200/90 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></span>
                  Scroll to zoom
                </div>
                <div className="text-xs text-yellow-200/90 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></span>
                  Hover over thoughts for details
                </div>
                <div className="text-xs text-yellow-200/90 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></span>
                  Click to select a thought
                </div>
                <div className="text-xs text-yellow-200/90 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></span>
                  Double-click to merge nearby thoughts
                </div>
                <div className="text-xs text-yellow-200/90 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></span>
                  Press + to add random thought
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-yellow-400/30">
              <div className="text-sm text-green-400 font-bold mb-3">
                Stats
              </div>
              <div className="space-y-2 pl-6">
                <div className="text-xs text-yellow-200">
                  Active Thoughts: <span className="text-green-400 font-bold text-sm">{thoughts.length}</span>
                </div>
                {currentSession && (
                  <>
                    <div className="text-xs text-yellow-200/90">
                      Session: <span className="text-green-400 font-semibold">{currentSession.title || 'Untitled'}</span>
                    </div>
                    {!readOnly && (
                      <div className="mt-4 space-y-2">
                        <button
                          onClick={handleShare}
                          className="w-full bg-gradient-to-r from-green-400 to-green-500 hover:from-green-300 hover:to-green-400 text-black font-bold px-4 py-2.5 rounded-xl text-xs transition-all duration-300 shadow-[0_0_15px_rgba(74,222,128,0.5)] hover:shadow-[0_0_25px_rgba(74,222,128,0.8)] border-2 border-green-300 transform hover:scale-105"
                        >
                          Share Session
                        </button>
                        {isSaving && (
                          <div className="text-xs text-yellow-400 animate-pulse flex items-center gap-2 justify-center">
                            <span className="animate-spin">Saving...</span>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Thought Input */}
      {!readOnly && (
        <ThoughtInput onAdd={handleAddThought} />
      )}

      {/* Click Effect Ripple */}
      {clickEffect && (
        <div
          className="fixed pointer-events-none z-[70] rounded-full border-2 border-yellow-400"
          style={{
            left: `${clickEffect.x - 20}px`,
            top: `${clickEffect.y - 20}px`,
            width: '40px',
            height: '40px',
            animation: 'ping 0.6s cubic-bezier(0, 0, 0.2, 1)',
            boxShadow: '0 0 20px rgba(250, 204, 21, 0.8)',
          }}
        />
      )}

      {/* Keyboard Shortcuts Help */}
      {showKeyboardShortcuts && (
        <div className="fixed top-20 right-4 z-50 backdrop-blur-md border-2 border-yellow-400/60 rounded-2xl p-6 min-w-[280px] shadow-[0_0_40px_rgba(250,204,21,0.5)] animate-slide-up" style={{ backgroundColor: '#0f0f0f' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-yellow-400 text-lg font-bold">
              Keyboard Shortcuts
            </h3>
            <button
              onClick={() => setShowKeyboardShortcuts(false)}
              className="text-yellow-400 hover:text-yellow-300 text-xl transition-colors"
            >
              ×
            </button>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-yellow-200">
              <span className="font-bold">H</span>
              <span>Toggle this help</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span className="font-bold">C</span>
              <span>Toggle controls</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span className="font-bold">ESC</span>
              <span>Deselect thought</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span className="font-bold">R</span>
              <span>Reset camera</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span className="font-bold">+</span>
              <span>Add random thought</span>
            </div>
            <div className="pt-2 mt-2 border-t border-yellow-400/30 text-xs text-green-300">
              Click bubbles to select, double-click to merge nearby thoughts
            </div>
          </div>
        </div>
      )}

      {/* Selected Thought Highlight */}
      {selectedThought && (
        <div className="fixed bottom-20 left-4 z-50 backdrop-blur-md border-2 border-yellow-400/60 rounded-2xl p-5 min-w-[300px] shadow-[0_0_40px_rgba(250,204,21,0.5)] animate-slide-up" style={{ backgroundColor: '#0f0f0f' }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-yellow-400 text-lg font-bold">
              Selected Thought
            </h3>
            <button
              onClick={() => setSelectedThought(null)}
              className="text-yellow-400 hover:text-yellow-300 transition-colors"
            >
              ×
            </button>
          </div>
          <div className="text-yellow-200 mb-3 font-medium">{selectedThought.text}</div>
          <div className="text-xs space-y-1 text-green-300">
            <div>Energy: {(selectedThought.energy * 100).toFixed(0)}%</div>
            <div>Lifespan: {(selectedThought.lifespan * 100).toFixed(0)}%</div>
            <div className="pt-2 text-yellow-400/70 italic">
              Double-click another thought nearby to merge
            </div>
          </div>
        </div>
      )}
      {clickEffect && (
        <div
          className="fixed pointer-events-none z-[70] rounded-full border-2 border-yellow-400 animate-ping"
          style={{
            left: `${clickEffect.x - 20}px`,
            top: `${clickEffect.y - 20}px`,
            width: '40px',
            height: '40px',
            animation: 'ping 0.6s cubic-bezier(0, 0, 0.2, 1)',
          }}
        />
      )}

      {/* Keyboard Shortcuts Help */}
      {showKeyboardShortcuts && (
        <div className="fixed top-20 right-4 z-50 backdrop-blur-md border-2 border-yellow-400/60 rounded-2xl p-6 min-w-[280px] shadow-[0_0_40px_rgba(250,204,21,0.5)] animate-slide-up" style={{ backgroundColor: '#0f0f0f' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-yellow-400 text-lg font-bold">
              Keyboard Shortcuts
            </h3>
            <button
              onClick={() => setShowKeyboardShortcuts(false)}
              className="text-yellow-400 hover:text-yellow-300 text-xl"
            >
              ×
            </button>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-yellow-200">
              <span>H</span>
              <span>Toggle this help</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span>C</span>
              <span>Toggle controls</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span>ESC</span>
              <span>Deselect thought</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span>R</span>
              <span>Reset camera</span>
            </div>
            <div className="flex justify-between text-yellow-200">
              <span>+</span>
              <span>Add random thought</span>
            </div>
            <div className="pt-2 mt-2 border-t border-yellow-400/30 text-xs text-green-300">
              Click bubbles to select, double-click to merge nearby thoughts
            </div>
          </div>
        </div>
      )}

      {/* Selected Thought Highlight */}
      {selectedThought && (
        <div className="fixed bottom-20 left-4 z-50 backdrop-blur-md border-2 border-yellow-400/60 rounded-2xl p-5 min-w-[300px] shadow-[0_0_40px_rgba(250,204,21,0.5)] animate-slide-up" style={{ backgroundColor: '#0f0f0f' }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-yellow-400 text-lg font-bold">
              Selected Thought
            </h3>
            <button
              onClick={() => setSelectedThought(null)}
              className="text-yellow-400 hover:text-yellow-300"
            >
              ×
            </button>
          </div>
          <div className="text-yellow-200 mb-3 font-medium">{selectedThought.text}</div>
          <div className="text-xs space-y-1 text-green-300">
            <div>Energy: {(selectedThought.energy * 100).toFixed(0)}%</div>
            <div>Lifespan: {(selectedThought.lifespan * 100).toFixed(0)}%</div>
            <div className="pt-2 text-yellow-400/70 italic">
              Double-click another thought nearby to merge
            </div>
          </div>
        </div>
      )}
    </>
  );
}
