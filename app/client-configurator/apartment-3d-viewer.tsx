"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { DoorOpening, RoomBlock, WallBlock } from "./layout-designer";

type CameraPreset = "sales" | "top" | "walk";

const planWidthMeters = 12;
const planDepthMeters = 9;
const wallHeightMeters = 2.7;
const wallThicknessMeters = 0.14;

function percentToMetersX(value: number) {
  return (value / 100) * planWidthMeters - planWidthMeters / 2;
}

function percentToMetersZ(value: number) {
  return (value / 100) * planDepthMeters - planDepthMeters / 2;
}

function roomHeight(room: RoomBlock) {
  if (room.type === "balcony") {
    return 0.08;
  }

  if (room.type === "bathroom" || room.type === "kitchen") {
    return 0.22;
  }

  return 0.16;
}

function colorForRoom(room: RoomBlock) {
  const palette: Record<RoomBlock["type"], string> = {
    balcony: "#22c55e",
    bathroom: "#0ea5e9",
    bedroom: "#a855f7",
    kitchen: "#f59e0b",
    living: "#67e8f9",
    storage: "#94a3b8",
  };

  return palette[room.type];
}

function addEdges(mesh: THREE.Mesh, color = 0xffffff) {
  const edges = new THREE.EdgesGeometry(mesh.geometry);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.34,
    }),
  );
  mesh.add(line);
}

function cameraPositionForPreset(preset: CameraPreset) {
  if (preset === "top") {
    return new THREE.Vector3(0, 12.5, 0.01);
  }

  if (preset === "walk") {
    return new THREE.Vector3(-4.8, 2.1, 5.6);
  }

  return new THREE.Vector3(6.5, 6.2, 7.2);
}

export function Apartment3DViewer({
  areaSqm,
  doors,
  presentationMode = false,
  rooms,
  walls,
}: {
  areaSqm: number;
  doors: DoorOpening[];
  presentationMode?: boolean;
  rooms: RoomBlock[];
  walls: WallBlock[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("sales");
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const canvasElement = canvas;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      canvas: canvasElement,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(presentationMode ? 0x07111f : 0x020617, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(presentationMode ? 0x07111f : 0x020617, 13, 24);

    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);
    const target = new THREE.Vector3(0, 0.45, 0);
    camera.position.copy(cameraPositionForPreset(cameraPreset));
    camera.lookAt(target);

    const ambient = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 2.2);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 2.8);
    sun.position.set(5.5, 8.5, 4.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0x67e8f9, 1.2);
    fill.position.set(-6, 4, -5);
    scene.add(fill);

    const model = new THREE.Group();
    scene.add(model);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(planWidthMeters, 0.12, planDepthMeters),
      new THREE.MeshStandardMaterial({
        color: presentationMode ? 0x263244 : 0x1e293b,
        metalness: 0.08,
        roughness: 0.7,
      }),
    );
    floor.position.y = -0.06;
    floor.receiveShadow = true;
    model.add(floor);

    const floorGrid = new THREE.GridHelper(14, 28, 0x67e8f9, 0x334155);
    floorGrid.position.y = 0.015;
    model.add(floorGrid);

    const exteriorWallMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.03,
      roughness: 0.5,
    });
    const exteriorWalls = [
      { d: wallThicknessMeters, w: planWidthMeters, x: 0, z: -planDepthMeters / 2 },
      { d: wallThicknessMeters, w: planWidthMeters, x: 0, z: planDepthMeters / 2 },
      { d: planDepthMeters, w: wallThicknessMeters, x: -planWidthMeters / 2, z: 0 },
      { d: planDepthMeters, w: wallThicknessMeters, x: planWidthMeters / 2, z: 0 },
    ];

    for (const exteriorWall of exteriorWalls) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(exteriorWall.w, wallHeightMeters, exteriorWall.d),
        exteriorWallMaterial,
      );
      mesh.position.set(exteriorWall.x, wallHeightMeters / 2, exteriorWall.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      addEdges(mesh, 0x94a3b8);
      model.add(mesh);
    }

    for (const room of rooms) {
      const width = (room.w / 100) * planWidthMeters;
      const depth = (room.h / 100) * planDepthMeters;
      const height = roomHeight(room);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(colorForRoom(room)),
          emissive: new THREE.Color(colorForRoom(room)).multiplyScalar(0.08),
          metalness: 0.08,
          opacity: room.type === "balcony" ? 0.55 : 0.72,
          roughness: 0.48,
          transparent: true,
        }),
      );
      mesh.position.set(
        percentToMetersX(room.x + room.w / 2),
        height / 2 + 0.03,
        percentToMetersZ(room.y + room.h / 2),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      addEdges(mesh, 0xffffff);
      model.add(mesh);
    }

    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.02,
      roughness: 0.44,
    });

    for (const wall of walls) {
      const isHorizontal = wall.orientation === "horizontal";
      const width = isHorizontal ? (wall.w / 100) * planWidthMeters : wallThicknessMeters;
      const depth = isHorizontal ? wallThicknessMeters : (wall.h / 100) * planDepthMeters;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeightMeters, depth), wallMaterial);
      mesh.position.set(
        percentToMetersX(wall.x + wall.w / 2),
        wallHeightMeters / 2,
        percentToMetersZ(wall.y + wall.h / 2),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      addEdges(mesh, 0x64748b);
      model.add(mesh);
    }

    const doorMaterial = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.25,
      metalness: 0.08,
      roughness: 0.36,
    });

    for (const door of doors) {
      const isHorizontal = door.orientation === "horizontal";
      const width = isHorizontal ? (door.w / 100) * planWidthMeters : 0.34;
      const depth = isHorizontal ? 0.34 : (door.h / 100) * planDepthMeters;
      const threshold = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), doorMaterial);
      threshold.position.set(
        percentToMetersX(door.x + door.w / 2),
        0.09,
        percentToMetersZ(door.y + door.h / 2),
      );
      threshold.castShadow = true;
      threshold.receiveShadow = true;
      addEdges(threshold, 0xfbbf24);
      model.add(threshold);

      const header = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), doorMaterial);
      header.position.set(
        percentToMetersX(door.x + door.w / 2),
        2.14,
        percentToMetersZ(door.y + door.h / 2),
      );
      header.castShadow = true;
      addEdges(header, 0xfbbf24);
      model.add(header);
    }

    const foundation = new THREE.Mesh(
      new THREE.CylinderGeometry(7.3, 7.3, 0.05, 80),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.02,
        roughness: 0.85,
      }),
    );
    foundation.position.y = -0.14;
    foundation.receiveShadow = true;
    scene.add(foundation);

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let yaw = cameraPreset === "walk" ? -0.68 : 0.72;
    let pitch = cameraPreset === "top" ? 1.54 : cameraPreset === "walk" ? 0.3 : 0.72;
    let radius = cameraPreset === "walk" ? 7.4 : cameraPreset === "top" ? 12.5 : 11.6;
    let dragging = false;
    let previousX = 0;
    let previousY = 0;

    function resize() {
      const rect = canvasElement.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function updateCamera() {
      const clampedPitch = Math.min(1.55, Math.max(0.18, pitch));
      camera.position.set(
        Math.sin(yaw) * Math.cos(clampedPitch) * radius,
        Math.sin(clampedPitch) * radius,
        Math.cos(yaw) * Math.cos(clampedPitch) * radius,
      );
      camera.lookAt(target);
    }

    function animate() {
      if (autoRotate && !dragging && cameraPreset === "sales") {
        yaw += 0.0025;
      }

      updateCamera();
      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(animate);
    }

    function onPointerDown(event: PointerEvent) {
      dragging = true;
      previousX = event.clientX;
      previousY = event.clientY;
      canvasElement.setPointerCapture(event.pointerId);
    }

    function onPointerMove(event: PointerEvent) {
      if (!dragging) {
        return;
      }

      const deltaX = event.clientX - previousX;
      const deltaY = event.clientY - previousY;
      previousX = event.clientX;
      previousY = event.clientY;
      yaw -= deltaX * 0.008;
      pitch = Math.min(1.55, Math.max(0.18, pitch + deltaY * 0.006));
    }

    function onPointerUp(event: PointerEvent) {
      dragging = false;
      canvasElement.releasePointerCapture(event.pointerId);
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      radius = Math.min(18, Math.max(4.8, radius + event.deltaY * 0.01));
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvasElement);
    canvasElement.addEventListener("pointerdown", onPointerDown);
    canvasElement.addEventListener("pointermove", onPointerMove);
    canvasElement.addEventListener("pointerup", onPointerUp);
    canvasElement.addEventListener("wheel", onWheel, { passive: false });
    resize();
    animate();

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      canvasElement.removeEventListener("pointerdown", onPointerDown);
      canvasElement.removeEventListener("pointermove", onPointerMove);
      canvasElement.removeEventListener("pointerup", onPointerUp);
      canvasElement.removeEventListener("wheel", onWheel);
      renderer.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const material = object.material;

          if (Array.isArray(material)) {
            material.forEach((entry) => entry.dispose());
          } else {
            material.dispose();
          }
        }
      });
    };
  }, [autoRotate, cameraPreset, doors, presentationMode, rooms, walls]);

  return (
    <section
      className={presentationMode ? "designer-studio designer-studio-client" : "designer-studio"}
      aria-label="Three dimensional apartment designer"
    >
      <div className="designer-studio-header">
        <div>
          <p className="text-sm text-cyan-200">{presentationMode ? "Client 3D Preview" : "3D Design Studio"}</p>
          <h3>
            {presentationMode
              ? "Explore the apartment feeling before it becomes a standard module takeoff."
              : "Walk the factory-safe apartment before it becomes a project."}
          </h3>
        </div>
        <div className="designer-view-actions">
          <button
            className={cameraPreset === "sales" ? "designer-segment-active" : ""}
            type="button"
            onClick={() => setCameraPreset("sales")}
          >
            Sales View
          </button>
          <button
            className={cameraPreset === "top" ? "designer-segment-active" : ""}
            type="button"
            onClick={() => setCameraPreset("top")}
          >
            Plan View
          </button>
          <button
            className={cameraPreset === "walk" ? "designer-segment-active" : ""}
            type="button"
            onClick={() => setCameraPreset("walk")}
          >
            Walkthrough
          </button>
          <button
            className={autoRotate ? "designer-segment-active" : ""}
            type="button"
            onClick={() => setAutoRotate((current) => !current)}
          >
            Auto Rotate
          </button>
        </div>
      </div>

      <div className="designer-studio-stage">
        <canvas ref={canvasRef} />
        <div className="designer-studio-overlay">
          <span>{rooms.length} spaces</span>
          <span>{walls.length + 4} walls</span>
          <span>{doors.length} door openings</span>
          <span>{areaSqm} sqm interpreted</span>
        </div>
      </div>

      <div className="designer-studio-foot">
        <span>{presentationMode ? "Drag to explore" : "Drag to orbit"}</span>
        <span>Scroll to zoom</span>
        <span>{presentationMode ? "Warm daylight preview" : "2.7m wall height"}</span>
        <span>{presentationMode ? "Standard apartment family" : "AAC module-ready geometry"}</span>
      </div>
    </section>
  );
}
