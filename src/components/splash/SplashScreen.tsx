'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

interface SplashScreenProps {
  onEnter: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onEnter }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const sceneRef = useRef<any>(null);
  const rendererRef = useRef<any>(null);
  const animationIdRef = useRef<number | null>(null);
  const isInitializedRef = useRef(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  // Keyboard event handler for Enter key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.key === 'Enter' || event.key === ' ') && isLoaded) {
        // Only prevent default if we're actually handling the event
        event.preventDefault();
        onEnter();
      }
    };

    // Only add event listener when splash screen is loaded and visible
    if (isLoaded) {
      document.addEventListener('keydown', handleKeyDown);
    }

    // Cleanup event listener on unmount or when isLoaded changes
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onEnter, isLoaded]);

  useEffect(() => {
    // Only run in browser environment and prevent re-initialization
    if (typeof window === 'undefined' || isInitializedRef.current) return;
    
    // Dynamic import Three.js to reduce initial bundle size
    const initThreeJS = async () => {
      try {
        if (!mountRef.current || isInitializedRef.current) return;
        
        // Mark as initialized to prevent re-initialization
        isInitializedRef.current = true;
        
        // Dynamically import Three.js modules
        const [THREE, { OrbitControls }] = await Promise.all([
          import('three'),
          import('three/addons/controls/OrbitControls.js')
        ]);
        
        // Scene setup
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a0a); // Dark background for neon effect
        sceneRef.current = scene;
        
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
        camera.position.set(0, 4, 21);
        
        const renderer = new THREE.WebGLRenderer({ 
          antialias: false, // Disable antialiasing for better performance
          alpha: true,
          powerPreference: 'high-performance' // Request high-performance GPU
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); // Limit pixel ratio for performance
        rendererRef.current = renderer;
        
        mountRef.current.appendChild(renderer.domElement);
        
        // Responsive handling with debouncing
        let resizeTimeout: NodeJS.Timeout;
        const handleResize = () => {
          clearTimeout(resizeTimeout);
          resizeTimeout = setTimeout(() => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
          }, 100);
        };
        window.addEventListener('resize', handleResize);
        
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.enablePan = false;
        controls.enableZoom = false;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.3; // Reduced rotation speed
        
        const gu = {
          time: { value: 0 }
        };
        
        // Particle system setup - SIGNIFICANTLY REDUCED particle count
        const sizes: number[] = [];
        const shift: number[] = [];
        
        const pushShift = () => {
          shift.push(
            Math.random() * Math.PI,
            Math.random() * Math.PI * 2,
            (Math.random() * 0.9 + 0.1) * Math.PI * 0.1,
            Math.random() * 0.9 + 0.1
          );
        };
        
        // Reduced from 30,000 to 8,000 particles
        const pts: any[] = new Array(8000).fill(null).map(() => {
          sizes.push(Math.random() * 1.5 + 0.5);
          pushShift();
          return new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * 0.5 + 9.5);
        });
        
        // Reduced from 50,000 to 12,000 particles in cylindrical distribution
        for (let i = 0; i < 12000; i++) {
          const r = 10, R = 40;
          const rand = Math.pow(Math.random(), 1.5);
          const radius = Math.sqrt(R * R * rand + (1 - rand) * r * r);
          pts.push(new THREE.Vector3().setFromCylindricalCoords(
            radius, 
            Math.random() * 2 * Math.PI, 
            (Math.random() - 0.5) * 2
          ));
          sizes.push(Math.random() * 1.5 + 0.5);
          pushShift();
        }
        
        const geometry = new THREE.BufferGeometry().setFromPoints(pts);
        geometry.setAttribute('sizes', new THREE.Float32BufferAttribute(sizes, 1));
        geometry.setAttribute('shift', new THREE.Float32BufferAttribute(shift, 4));
        
        const material = new THREE.PointsMaterial({
          size: 0.125,
          transparent: true,
          depthTest: false,
          blending: THREE.AdditiveBlending
        });
        
        // Type assertion for shader modification - THREE.js doesn't expose shader types
        interface ShaderUniforms {
          [key: string]: { value: unknown };
        }
        
        interface Shader {
          uniforms: ShaderUniforms;
          vertexShader: string;
          fragmentShader: string;
        }
        
        // Use unknown type assertion to handle THREE.js type incompatibility
        (material as unknown as { onBeforeCompile?: (shader: Shader) => void }).onBeforeCompile = (shader: Shader) => {
            shader.uniforms.time = gu.time;
            shader.vertexShader = `
              uniform float time;
              attribute float sizes;
              attribute vec4 shift;
              varying vec3 vColor;
              ${shader.vertexShader}
            `.replace(
              'gl_PointSize = size;',
              'gl_PointSize = size * sizes;'
            ).replace(
              '#include <color_vertex>',
              `#include <color_vertex>
                float d = length(abs(position) / vec3(40., 10., 40));
                d = clamp(d, 0., 1.);
                // Tiffany blue neon colors (#81D8D0 and variations)
                vColor = mix(vec3(129., 216., 208.), vec3(64., 224., 208.), d) / 255.;
              `
            ).replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
                float t = time;
                float moveT = mod(shift.x + shift.z * t, 6.28318530718);
                float moveS = mod(shift.y + shift.z * t, 6.28318530718);
                transformed += vec3(cos(moveS) * sin(moveT), cos(moveT), sin(moveS) * sin(moveT)) * shift.w;
              `
            );
            
            shader.fragmentShader = `
              varying vec3 vColor;
              ${shader.fragmentShader}
            `.replace(
              'vec4 diffuseColor = vec4( diffuse, opacity );',
              `float d = length(gl_PointCoord.xy - 0.5);
               vec4 diffuseColor = vec4( vColor, smoothstep(0.5, 0.1, d) );`
            );
        };
        
        const points = new THREE.Points(geometry, material);
        points.rotation.order = 'ZYX';
        points.rotation.z = 0.2;
        scene.add(points);
        
        const clock = new THREE.Clock();
        
        // Optimized animation loop with frame rate limiting
        let lastTime = 0;
        const targetFPS = 30; // Limit to 30 FPS for better performance
        const frameInterval = 1000 / targetFPS;
        let isAnimating = true;
        
        const animate = (currentTime: number) => {
          if (!isAnimating) return;
          
          animationIdRef.current = requestAnimationFrame(animate);
          
          if (currentTime - lastTime < frameInterval) return;
          lastTime = currentTime;
          
          controls.update();
          const t = clock.getElapsedTime() * 0.3; // Reduced animation speed
          gu.time.value = t * Math.PI;
          points.rotation.y = t * 0.03; // Reduced rotation speed
          
          renderer.render(scene, camera);
        };
        
        animate(0);
        setIsLoaded(true);
        
        // Store cleanup function
        cleanupRef.current = () => {
          isAnimating = false;
          if (animationIdRef.current) {
            cancelAnimationFrame(animationIdRef.current);
            animationIdRef.current = null;
          }
          window.removeEventListener('resize', handleResize);
          if (resizeTimeout) clearTimeout(resizeTimeout);
          if (mountRef.current && renderer.domElement) {
            mountRef.current.removeChild(renderer.domElement);
          }
          renderer.dispose();
          geometry.dispose();
          material.dispose();
        };
        
        // Cleanup function
        return cleanupRef.current;
        
      } catch (error) {
          console.error('Error initializing Three.js:', error);
          setIsLoaded(true); // Show button even if 3D fails
          isInitializedRef.current = true; // Mark as initialized even on error
        }
      };
      
      // Add a small delay to prevent blocking the main thread
      const timeoutId = setTimeout(initThreeJS, 100);
      
      // Cleanup function
      return () => {
        clearTimeout(timeoutId);
        if (cleanupRef.current) {
          cleanupRef.current();
        }
        if (animationIdRef.current) {
          cancelAnimationFrame(animationIdRef.current);
        }
        // Reset initialization flag on unmount
        isInitializedRef.current = false;
      };
  }, []); // Empty dependency array to run only once
  
  return (
    <div className="fixed inset-0 z-50 bg-black overflow-hidden">
      {/* 3D Canvas Container */}
      <div 
        ref={mountRef} 
        className="absolute inset-0"
        style={{ background: 'radial-gradient(circle at center, #0a0a0a 0%, #000000 100%)' }}
      />
      
      {/* UI Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        {/* Logo/Title Area */}
        <div className="text-center mb-8 animate-fade-in">
          <h1 className="text-6xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#81D8D0] to-[#40E0D0] mb-4 animate-pulse" style={{
            textShadow: '0 0 20px rgba(129, 216, 208, 0.8), 0 0 40px rgba(129, 216, 208, 0.6), 0 0 60px rgba(129, 216, 208, 0.4)',
            filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.8))'
          }}>
            StudyCopilot
          </h1>
          <p className="text-xl md:text-2xl text-[#81D8D0] font-medium animate-fade-in-delay" style={{
            textShadow: '0 0 15px rgba(129, 216, 208, 0.9), 0 0 30px rgba(129, 216, 208, 0.7), 0 2px 4px rgba(0, 0, 0, 0.8)',
            opacity: '0.95'
          }}>
            Your AI-Powered Learning Companion
          </p>
        </div>
        
        {/* Enter Button */}
        {isLoaded && (
          <Button
            onClick={onEnter}
            className="
              relative px-12 py-6 text-xl font-semibold
              bg-transparent border-2 border-[#81D8D0]
              text-[#81D8D0] hover:text-black
              transition-all duration-300 ease-in-out
              hover:bg-[#81D8D0] hover:shadow-[0_0_30px_#81D8D0]
              animate-bounce-subtle
              group
            "
            style={{
              textShadow: '0 0 10px rgba(129, 216, 208, 0.8), 0 0 20px rgba(129, 216, 208, 0.6), 0 2px 4px rgba(0, 0, 0, 0.8)',
              boxShadow: '0 0 20px rgba(129, 216, 208, 0.4), inset 0 0 20px rgba(129, 216, 208, 0.1)'
            }}
          >
            <span className="relative z-10">ENTER</span>
            <div className="absolute inset-0 bg-[#81D8D0] opacity-0 group-hover:opacity-20 transition-opacity duration-300 rounded" />
          </Button>
        )}
        
        {/* Loading indicator */}
        {!isLoaded && (
          <div className="flex items-center space-x-2 text-[#81D8D0]" style={{
            textShadow: '0 0 10px rgba(129, 216, 208, 0.8), 0 0 20px rgba(129, 216, 208, 0.6), 0 2px 4px rgba(0, 0, 0, 0.8)'
          }}>
            <div className="w-4 h-4 border-2 border-[#81D8D0] border-t-transparent rounded-full animate-spin" style={{
              boxShadow: '0 0 15px rgba(129, 216, 208, 0.6)'
            }} />
            <span className="font-medium">Loading Experience...</span>
          </div>
        )}
      </div>
      
      {/* Custom CSS for animations */}
      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        
        .animate-fade-in {
          animation: fade-in 1.5s ease-out;
        }
        
        .animate-fade-in-delay {
          animation: fade-in 1.5s ease-out 0.5s both;
        }
        
        .animate-bounce-subtle {
          animation: bounce-subtle 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;