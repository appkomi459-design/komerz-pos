import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface Rubro3DCanvasProps {
  artKey: string;
}

function mat(
  color: number,
  opts: {
    metalness?: number;
    roughness?: number;
    emissive?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    clearcoat?: number;
    envMapIntensity?: number;
  } = {},
) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: opts.metalness ?? 0.14,
    roughness: opts.roughness ?? 0.28,
    clearcoat: opts.clearcoat ?? 0.55,
    clearcoatRoughness: 0.15,
    envMapIntensity: opts.envMapIntensity ?? 1.25,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

function lathe(points: [number, number][], segments = 36) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
}

function addPedestalAndSparks(root: THREE.Group, accentColor: number, orbiters: THREE.Object3D[]) {
  // Pedestal circular biselado sutil debajo
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.65, 0.1, 48),
    mat(0xffffff, { metalness: 0.25, roughness: 0.25, transparent: true, opacity: 0.22 }),
  );
  baseRing.position.set(0, -1.04, 0);
  root.add(baseRing);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.03, 16, 48),
    mat(accentColor, { emissive: accentColor, emissiveIntensity: 0.5, roughness: 0.2 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, -0.99, 0);
  root.add(rim);

  // Partículas 3D brillantes flotando alrededor
  const sparkCoords: [number, number, number, number][] = [
    [-1.45, 0.85, 0.35, 0.09],
    [1.48, 0.78, -0.2, 0.08],
    [1.38, -0.45, 0.55, 0.07],
    [-1.35, -0.35, 0.5, 0.06],
  ];
  sparkCoords.forEach(([x, y, z, r], i) => {
    const s = new THREE.Mesh(
      new THREE.OctahedronGeometry(r, 0),
      mat(i % 2 === 0 ? 0xfde047 : accentColor, {
        emissive: i % 2 === 0 ? 0xfacc15 : accentColor,
        emissiveIntensity: 0.85,
        roughness: 0.15,
      }),
    );
    s.position.set(x, y, z);
    root.add(s);
    orbiters.push(s);
  });
}

function buildRubroScene(artKey: string): {
  root: THREE.Group;
  orbiters: THREE.Object3D[];
  spinners: THREE.Object3D[];
} {
  const root = new THREE.Group();
  const orbiters: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];

  switch (artKey) {
    case 'hardware': {
      addPedestalAndSparks(root, 0xf97316, orbiters);

      // Engranaje 3D girando detrás
      const gear = new THREE.Group();
      const gRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.14, 16, 36),
        mat(0xfbbf24, { metalness: 0.85, roughness: 0.2 }),
      );
      gear.add(gRing);
      for (let i = 0; i < 8; i++) {
        const tooth = new THREE.Mesh(
          new RoundedBoxGeometry(0.18, 0.24, 0.18, 3, 0.03),
          mat(0xfbbf24, { metalness: 0.85, roughness: 0.2 }),
        );
        const ang = (i / 8) * Math.PI * 2;
        tooth.position.set(Math.cos(ang) * 0.78, Math.sin(ang) * 0.78, 0);
        tooth.rotation.z = ang;
        gear.add(tooth);
      }
      gear.position.set(0.62, 0.35, -0.55);
      root.add(gear);
      spinners.push(gear);

      // Caja de herramientas biselada
      const box = new THREE.Mesh(
        new RoundedBoxGeometry(1.75, 0.74, 1.05, 4, 0.08),
        mat(0xea580c, { roughness: 0.25, clearcoat: 0.7 }),
      );
      box.position.set(-0.25, -0.56, 0);
      root.add(box);

      const lid = new THREE.Mesh(
        new RoundedBoxGeometry(1.82, 0.18, 1.12, 4, 0.06),
        mat(0xc2410c, { roughness: 0.25 }),
      );
      lid.position.set(-0.25, -0.16, 0);
      root.add(lid);

      const latch = new THREE.Mesh(
        new RoundedBoxGeometry(0.3, 0.18, 0.1, 3, 0.03),
        mat(0xfde047, { metalness: 0.8, roughness: 0.18 }),
      );
      latch.position.set(-0.25, -0.2, 0.56);
      root.add(latch);

      // Casco curvo torneado
      const helmet = new THREE.Group();
      const dome = new THREE.Mesh(
        lathe([
          [0.01, 0.62],
          [0.35, 0.56],
          [0.6, 0.32],
          [0.68, 0.0],
          [0.82, -0.05],
        ]),
        mat(0xfacc15, { roughness: 0.15, clearcoat: 0.95 }),
      );
      helmet.add(dome);
      const ridge = new THREE.Mesh(
        new RoundedBoxGeometry(0.16, 0.14, 1.12, 4, 0.04),
        mat(0xfef08a, { roughness: 0.18 }),
      );
      ridge.position.y = 0.54;
      helmet.add(ridge);
      helmet.position.set(-0.25, 0.04, 0.06);
      helmet.rotation.z = -0.1;
      root.add(helmet);

      // Llave inglesa cromada
      const wrench = new THREE.Group();
      const shaft = new THREE.Mesh(
        new RoundedBoxGeometry(0.2, 1.38, 0.1, 3, 0.03),
        mat(0xf1f5f9, { metalness: 0.95, roughness: 0.12 }),
      );
      wrench.add(shaft);
      const headTop = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.08, 16, 28, Math.PI * 1.45),
        mat(0xffffff, { metalness: 0.95, roughness: 0.1 }),
      );
      headTop.position.y = 0.72;
      headTop.rotation.z = 0.5;
      wrench.add(headTop);
      const headBot = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.07, 16, 28),
        mat(0xffffff, { metalness: 0.95, roughness: 0.1 }),
      );
      headBot.position.y = -0.72;
      wrench.add(headBot);
      wrench.position.set(1.08, 0.15, 0.3);
      wrench.rotation.z = -0.42;
      root.add(wrench);
      orbiters.push(wrench);
      break;
    }

    case 'shoes': {
      addPedestalAndSparks(root, 0xa855f7, orbiters);

      // Caja biselada abierta detrás
      const box = new THREE.Group();
      const bBody = new THREE.Mesh(
        new RoundedBoxGeometry(1.72, 0.74, 1.15, 4, 0.07),
        mat(0xf97316, { roughness: 0.3 }),
      );
      box.add(bBody);
      const bLid = new THREE.Mesh(
        new RoundedBoxGeometry(1.8, 0.16, 1.22, 4, 0.05),
        mat(0xffedd5, { roughness: 0.25 }),
      );
      bLid.position.set(0, 0.44, -0.18);
      bLid.rotation.x = -0.22;
      box.add(bLid);
      box.position.set(-0.22, -0.54, -0.26);
      box.rotation.y = 0.28;
      root.add(box);

      // Zapatilla deportiva 3D suavizada
      const sneaker = new THREE.Group();
      const sole = new THREE.Mesh(
        new RoundedBoxGeometry(1.98, 0.26, 0.8, 5, 0.1),
        mat(0xffffff, { roughness: 0.18, clearcoat: 0.75 }),
      );
      sole.position.set(0, -0.22, 0);
      sneaker.add(sole);

      const airBubble = new THREE.Mesh(
        new RoundedBoxGeometry(0.56, 0.12, 0.82, 4, 0.04),
        mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.1 }),
      );
      airBubble.position.set(-0.44, -0.22, 0);
      sneaker.add(airBubble);

      const upper = new THREE.Mesh(
        new RoundedBoxGeometry(1.26, 0.56, 0.74, 5, 0.14),
        mat(0x7c3aed, { roughness: 0.28, clearcoat: 0.45 }),
      );
      upper.position.set(-0.24, 0.16, 0);
      sneaker.add(upper);

      const toe = new THREE.Mesh(
        new THREE.SphereGeometry(0.37, 28, 20),
        mat(0x8b5cf6, { roughness: 0.28, clearcoat: 0.5 }),
      );
      toe.scale.set(1.58, 0.7, 0.98);
      toe.position.set(0.44, 0.02, 0);
      sneaker.add(toe);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.36, 0.36, 28),
        mat(0xc084fc, { roughness: 0.32 }),
      );
      collar.position.set(-0.54, 0.5, 0);
      sneaker.add(collar);

      const stripe = new THREE.Mesh(
        new RoundedBoxGeometry(1.18, 0.11, 0.77, 3, 0.04),
        mat(0xfde047, { metalness: 0.55, roughness: 0.18 }),
      );
      stripe.position.set(0.06, 0.05, 0);
      stripe.rotation.z = -0.14;
      sneaker.add(stripe);

      // Agujetas 3D
      for (let i = 0; i < 3; i++) {
        const lace = new THREE.Mesh(
          new RoundedBoxGeometry(0.18, 0.06, 0.44, 2, 0.02),
          mat(0xffffff, { roughness: 0.3 }),
        );
        lace.position.set(0.14 + i * 0.16, 0.33 - i * 0.07, 0);
        lace.rotation.z = -0.35;
        sneaker.add(lace);
      }

      sneaker.position.set(0.12, 0.24, 0.22);
      sneaker.rotation.set(0.16, -0.36, 0.14);
      root.add(sneaker);
      orbiters.push(sneaker);
      break;
    }

    case 'liquor': {
      addPedestalAndSparks(root, 0xa855f7, orbiters);

      // Botella curva torneada con LatheGeometry
      const bottle = new THREE.Mesh(
        lathe([
          [0.0, -0.82],
          [0.44, -0.82],
          [0.46, -0.75],
          [0.46, 0.12],
          [0.42, 0.32],
          [0.18, 0.55],
          [0.16, 0.95],
          [0.19, 1.02],
          [0.0, 1.02],
        ]),
        mat(0x059669, { roughness: 0.08, clearcoat: 1, metalness: 0.08 }),
      );
      bottle.position.set(-0.5, 0, 0);
      root.add(bottle);

      // Sello dorado superior
      const foil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.175, 0.175, 0.28, 32),
        mat(0xfbbf24, { metalness: 0.9, roughness: 0.15 }),
      );
      foil.position.set(-0.5, 0.88, 0);
      root.add(foil);

      // Etiqueta crema con borde dorado
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.468, 0.468, 0.5, 36),
        mat(0xfef3c7, { roughness: 0.45 }),
      );
      label.position.set(-0.5, -0.22, 0);
      root.add(label);

      // Copa estilizada torneada
      const glass = new THREE.Group();
      const cupShape = new THREE.Mesh(
        lathe([
          [0.0, -0.75],
          [0.36, -0.75],
          [0.36, -0.7],
          [0.06, -0.66],
          [0.05, -0.15],
          [0.12, -0.05],
          [0.52, 0.55],
          [0.49, 0.55],
          [0.1, -0.02],
          [0.0, -0.02],
        ]),
        mat(0xffffff, { roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.58 }),
      );
      glass.add(cupShape);

      const drink = new THREE.Mesh(
        lathe([
          [0.0, 0.0],
          [0.12, 0.02],
          [0.41, 0.42],
          [0.0, 0.42],
        ]),
        mat(0xf43f5e, { roughness: 0.1, clearcoat: 0.9, emissive: 0xbe123c, emissiveIntensity: 0.25 }),
      );
      glass.add(drink);

      // Cubito de hielo + cereza en la copa
      const ice = new THREE.Mesh(
        new RoundedBoxGeometry(0.18, 0.18, 0.18, 3, 0.03),
        mat(0xe0f2fe, { roughness: 0.08, transparent: true, opacity: 0.8 }),
      );
      ice.position.set(-0.08, 0.36, 0.05);
      ice.rotation.set(0.4, 0.5, 0.2);
      glass.add(ice);

      const cherry = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 16),
        mat(0xdc2626, { roughness: 0.1, clearcoat: 1 }),
      );
      cherry.position.set(0.32, 0.56, 0.12);
      glass.add(cherry);

      glass.position.set(0.68, 0.05, 0.22);
      root.add(glass);
      orbiters.push(glass);
      break;
    }

    case 'minimarket': {
      addPedestalAndSparks(root, 0x10b981, orbiters);

      const shelf = new THREE.Mesh(
        new RoundedBoxGeometry(1.48, 1.65, 0.58, 4, 0.06),
        mat(0xf8fafc, { roughness: 0.25 }),
      );
      shelf.position.set(-0.45, -0.05, -0.15);
      root.add(shelf);

      const header = new THREE.Mesh(
        new RoundedBoxGeometry(1.56, 0.24, 0.64, 4, 0.06),
        mat(0x10b981, { roughness: 0.22 }),
      );
      header.position.set(-0.45, 0.88, -0.15);
      root.add(header);

      const prodColors = [0xf43f5e, 0x3b82f6, 0xf59e0b, 0xec4899, 0x06b6d4, 0x8b5cf6];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const item = new THREE.Mesh(
            new RoundedBoxGeometry(0.32, 0.42, 0.28, 3, 0.04),
            mat(prodColors[r * 3 + c], { roughness: 0.22, clearcoat: 0.6 }),
          );
          item.position.set(-0.88 + c * 0.43, 0.3 - r * 0.64, 0.18);
          root.add(item);
        }
      }

      const cart = new THREE.Group();
      const basket = new THREE.Mesh(
        new RoundedBoxGeometry(0.95, 0.6, 0.72, 4, 0.06),
        mat(0xfbbf24, { metalness: 0.45, roughness: 0.22 }),
      );
      cart.add(basket);
      for (const wx of [-0.3, 0.3]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.08, 24),
          mat(0x0f172a, { roughness: 0.35 }),
        );
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, -0.42, 0);
        cart.add(wheel);
      }
      cart.position.set(0.84, -0.18, 0.32);
      root.add(cart);
      orbiters.push(cart);

      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.08, 32),
        mat(0xfde047, { metalness: 0.85, roughness: 0.15 }),
      );
      coin.rotation.x = Math.PI / 2;
      coin.position.set(0.9, 0.72, 0.35);
      root.add(coin);
      spinners.push(coin);
      break;
    }

    case 'electronics': {
      addPedestalAndSparks(root, 0x38bdf8, orbiters);

      const laptop = new THREE.Group();
      const base = new THREE.Mesh(
        new RoundedBoxGeometry(1.9, 0.1, 1.3, 3, 0.03),
        mat(0xcbd5e1, { metalness: 0.85, roughness: 0.18 }),
      );
      base.position.y = -0.5;
      laptop.add(base);

      const screenFrame = new THREE.Mesh(
        new RoundedBoxGeometry(1.88, 1.22, 0.08, 3, 0.03),
        mat(0xe2e8f0, { metalness: 0.8, roughness: 0.2 }),
      );
      screenFrame.position.set(0, 0.1, -0.62);
      screenFrame.rotation.x = -0.18;
      laptop.add(screenFrame);

      const screenGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.72, 1.06),
        mat(0x0284c7, { emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.12 }),
      );
      screenGlow.position.set(0, 0.1, -0.57);
      screenGlow.rotation.x = -0.18;
      laptop.add(screenGlow);

      const barCols = [0x38bdf8, 0x34d399, 0xfacc15];
      for (let i = 0; i < 3; i++) {
        const bh = 0.28 + i * 0.2;
        const bar = new THREE.Mesh(
          new RoundedBoxGeometry(0.24, bh, 0.12, 3, 0.03),
          mat(barCols[i], { emissive: barCols[i], emissiveIntensity: 0.45 }),
        );
        bar.position.set(-0.42 + i * 0.42, -0.15 + bh / 2, -0.45);
        laptop.add(bar);
      }

      laptop.position.set(-0.22, 0, 0);
      root.add(laptop);

      const phone = new THREE.Group();
      const pBody = new THREE.Mesh(
        new RoundedBoxGeometry(0.64, 1.22, 0.1, 4, 0.04),
        mat(0x0f172a, { metalness: 0.8, roughness: 0.18 }),
      );
      phone.add(pBody);
      const pScreen = new THREE.Mesh(
        new RoundedBoxGeometry(0.54, 1.08, 0.03, 3, 0.02),
        mat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.8 }),
      );
      pScreen.position.z = 0.045;
      phone.add(pScreen);
      phone.position.set(1.06, 0.1, 0.38);
      phone.rotation.y = -0.35;
      root.add(phone);
      orbiters.push(phone);
      break;
    }

    case 'dermocosmetics': {
      addPedestalAndSparks(root, 0xf472b6, orbiters);

      const bottle = new THREE.Mesh(
        lathe([
          [0.0, -0.78],
          [0.48, -0.78],
          [0.52, -0.68],
          [0.52, 0.15],
          [0.44, 0.36],
          [0.24, 0.42],
          [0.24, 0.56],
          [0.0, 0.56],
        ]),
        mat(0xf472b6, { roughness: 0.12, clearcoat: 1 }),
      );
      bottle.position.set(-0.46, 0, 0);
      root.add(bottle);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.28, 0.24, 32),
        mat(0xfbbf24, { metalness: 0.9, roughness: 0.15 }),
      );
      collar.position.set(-0.46, 0.56, 0);
      root.add(collar);

      const dropper = new THREE.Mesh(
        lathe([
          [0.0, 0.0],
          [0.16, 0.0],
          [0.15, 0.26],
          [0.1, 0.38],
          [0.0, 0.42],
        ]),
        mat(0x1e293b, { roughness: 0.35 }),
      );
      dropper.position.set(-0.46, 0.68, 0);
      root.add(dropper);

      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.5, 0.56, 36),
        mat(0xffffff, { roughness: 0.12, clearcoat: 0.95 }),
      );
      jar.position.set(0.58, -0.48, 0.18);
      root.add(jar);

      const jarCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.58, 0.18, 36),
        mat(0xfacc15, { metalness: 0.88, roughness: 0.15 }),
      );
      jarCap.position.set(0.58, -0.12, 0.18);
      root.add(jarCap);

      const drop = new THREE.Mesh(
        lathe([
          [0.0, -0.28],
          [0.24, -0.14],
          [0.26, 0.02],
          [0.12, 0.24],
          [0.0, 0.42],
        ]),
        mat(0x38bdf8, { roughness: 0.06, clearcoat: 1, emissive: 0x0284c7, emissiveIntensity: 0.35 }),
      );
      drop.position.set(0.66, 0.62, 0.3);
      root.add(drop);
      orbiters.push(drop);
      break;
    }

    case 'pharmacy': {
      addPedestalAndSparks(root, 0x10b981, orbiters);

      const jar = new THREE.Mesh(
        lathe([
          [0.0, -0.78],
          [0.5, -0.78],
          [0.54, -0.68],
          [0.54, 0.34],
          [0.44, 0.48],
          [0.0, 0.48],
        ]),
        mat(0xffffff, { roughness: 0.14, clearcoat: 0.9 }),
      );
      jar.position.set(-0.45, 0, 0);
      root.add(jar);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.43, 0.43, 0.28, 32),
        mat(0x0284c7, { roughness: 0.2 }),
      );
      cap.position.set(-0.45, 0.58, 0);
      root.add(cap);

      const crossGroup = new THREE.Group();
      const vBar = new THREE.Mesh(
        new RoundedBoxGeometry(0.18, 0.56, 0.1, 3, 0.03),
        mat(0x10b981, { emissive: 0x059669, emissiveIntensity: 0.45 }),
      );
      const hBar = new THREE.Mesh(
        new RoundedBoxGeometry(0.56, 0.18, 0.1, 3, 0.03),
        mat(0x10b981, { emissive: 0x059669, emissiveIntensity: 0.45 }),
      );
      crossGroup.add(vBar, hBar);
      crossGroup.position.set(-0.45, -0.14, 0.53);
      root.add(crossGroup);

      const capsule = new THREE.Group();
      const half1 = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.26, 0.32, 16, 28),
        mat(0xef4444, { roughness: 0.12, clearcoat: 0.9 }),
      );
      half1.position.y = 0.16;
      capsule.add(half1);
      const half2 = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.26, 0.32, 16, 28),
        mat(0xfbbf24, { roughness: 0.12, clearcoat: 0.9 }),
      );
      half2.position.y = -0.16;
      capsule.add(half2);
      capsule.position.set(0.78, 0.18, 0.28);
      capsule.rotation.z = -0.45;
      root.add(capsule);
      orbiters.push(capsule);
      break;
    }

    case 'clothing': {
      addPedestalAndSparks(root, 0xf472b6, orbiters);

      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.88, 20),
        mat(0xf1f5f9, { metalness: 0.9, roughness: 0.15 }),
      );
      stand.position.set(-0.35, -0.5, 0);
      root.add(stand);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.46, 0.08, 32),
        mat(0xffffff, { metalness: 0.85, roughness: 0.15 }),
      );
      base.position.set(-0.35, -0.92, 0);
      root.add(base);

      // Vestido torneado curvo
      const dress = new THREE.Mesh(
        lathe([
          [0.0, -0.48],
          [0.64, -0.48],
          [0.44, -0.08],
          [0.2, 0.28],
          [0.32, 0.62],
          [0.14, 0.78],
          [0.0, 0.78],
        ]),
        mat(0xf472b6, { roughness: 0.3, clearcoat: 0.5 }),
      );
      dress.position.set(-0.35, 0, 0);
      root.add(dress);

      const belt = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.045, 16, 32),
        mat(0xfacc15, { metalness: 0.88, roughness: 0.15 }),
      );
      belt.rotation.x = Math.PI / 2;
      belt.position.set(-0.35, 0.28, 0);
      root.add(belt);

      const bag = new THREE.Group();
      const bBody = new THREE.Mesh(
        new RoundedBoxGeometry(0.75, 0.88, 0.38, 4, 0.06),
        mat(0xffffff, { roughness: 0.2 }),
      );
      bag.add(bBody);
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.04, 14, 28, Math.PI),
        mat(0xe11d48, { roughness: 0.25 }),
      );
      handle.position.y = 0.44;
      bag.add(handle);
      bag.position.set(0.84, -0.1, 0.25);
      bag.rotation.y = -0.3;
      root.add(bag);
      orbiters.push(bag);
      break;
    }

    case 'restaurant': {
      addPedestalAndSparks(root, 0xf59e0b, orbiters);

      const burger = new THREE.Group();
      const bunBot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.64, 0.24, 36),
        mat(0xd97706, { roughness: 0.4 }),
      );
      bunBot.position.y = -0.45;
      burger.add(bunBot);

      const patty = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 0.22, 36),
        mat(0x7c2d12, { roughness: 0.55 }),
      );
      patty.position.y = -0.22;
      burger.add(patty);

      const cheese = new THREE.Mesh(
        new RoundedBoxGeometry(1.18, 0.09, 1.18, 3, 0.03),
        mat(0xfacc15, { roughness: 0.25 }),
      );
      cheese.position.y = -0.07;
      cheese.rotation.y = 0.35;
      burger.add(cheese);

      const lettuce = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.1, 32),
        mat(0x22c55e, { roughness: 0.35 }),
      );
      lettuce.position.y = 0.03;
      burger.add(lettuce);

      const bunTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mat(0xf59e0b, { roughness: 0.32, clearcoat: 0.5 }),
      );
      bunTop.position.y = 0.08;
      burger.add(bunTop);

      burger.position.set(-0.42, 0.05, 0);
      root.add(burger);

      const mug = new THREE.Group();
      const cup = new THREE.Mesh(
        lathe([
          [0.0, -0.32],
          [0.28, -0.32],
          [0.36, 0.32],
          [0.32, 0.32],
          [0.24, -0.26],
          [0.0, -0.26],
        ]),
        mat(0xffffff, { roughness: 0.12, clearcoat: 0.9 }),
      );
      mug.add(cup);
      const coffee = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.04, 28),
        mat(0x78350f, { roughness: 0.15 }),
      );
      coffee.position.y = 0.26;
      mug.add(coffee);
      const ear = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.04, 14, 24, Math.PI),
        mat(0xffffff, { roughness: 0.15 }),
      );
      ear.rotation.z = -Math.PI / 2;
      ear.position.set(0.34, 0, 0);
      mug.add(ear);
      mug.position.set(0.84, -0.05, 0.25);
      root.add(mug);
      orbiters.push(mug);
      break;
    }

    case 'icecream': {
      addPedestalAndSparks(root, 0xf472b6, orbiters);

      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.56, 1.35, 36),
        mat(0xd97706, { roughness: 0.45 }),
      );
      cone.rotation.x = Math.PI;
      cone.position.set(0, -0.45, 0);
      root.add(cone);

      const scoop1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 32, 24),
        mat(0xf472b6, { roughness: 0.18, clearcoat: 0.75 }),
      );
      scoop1.position.set(-0.24, 0.32, 0.12);
      root.add(scoop1);

      const scoop2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 32, 24),
        mat(0x34d399, { roughness: 0.18, clearcoat: 0.75 }),
      );
      scoop2.position.set(0.24, 0.32, -0.08);
      root.add(scoop2);

      const scoop3 = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 32, 24),
        mat(0xfef08a, { roughness: 0.18, clearcoat: 0.75 }),
      );
      scoop3.position.set(0, 0.72, 0);
      root.add(scoop3);

      const cherry = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 24, 18),
        mat(0xdc2626, { roughness: 0.08, clearcoat: 1 }),
      );
      cherry.position.set(0, 1.18, 0);
      root.add(cherry);
      orbiters.push(cherry);
      break;
    }

    case 'bakery': {
      addPedestalAndSparks(root, 0xfbbf24, orbiters);

      const tier1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.78, 0.52, 36),
        mat(0xfde68a, { roughness: 0.35 }),
      );
      tier1.position.set(-0.25, -0.42, 0);
      root.add(tier1);

      const frost1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.79, 0.79, 0.14, 36),
        mat(0xf472b6, { roughness: 0.15, clearcoat: 0.85 }),
      );
      frost1.position.set(-0.25, -0.14, 0);
      root.add(frost1);

      const tier2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.54, 0.42, 36),
        mat(0xfffbeb, { roughness: 0.3 }),
      );
      tier2.position.set(-0.25, 0.12, 0);
      root.add(tier2);

      const frost2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.12, 36),
        mat(0xf43f5e, { roughness: 0.15, clearcoat: 0.85 }),
      );
      frost2.position.set(-0.25, 0.34, 0);
      root.add(frost2);

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.36, 16),
        mat(0x38bdf8, { roughness: 0.2 }),
      );
      candle.position.set(-0.25, 0.58, 0);
      root.add(candle);

      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 18, 14),
        mat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 1.4 }),
      );
      flame.scale.set(0.8, 1.5, 0.8);
      flame.position.set(-0.25, 0.84, 0);
      root.add(flame);
      orbiters.push(flame);

      const croissant = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.16, 18, 32, Math.PI * 1.15),
        mat(0xd97706, { roughness: 0.3, clearcoat: 0.5 }),
      );
      croissant.position.set(0.92, -0.15, 0.25);
      croissant.rotation.z = -0.3;
      root.add(croissant);
      orbiters.push(croissant);
      break;
    }

    case 'butchery': {
      addPedestalAndSparks(root, 0xf43f5e, orbiters);

      const board = new THREE.Mesh(
        new RoundedBoxGeometry(1.95, 0.18, 1.2, 4, 0.06),
        mat(0xb45309, { roughness: 0.5 }),
      );
      board.position.set(0, -0.45, 0);
      root.add(board);

      const steak = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.65, 0.28, 32),
        mat(0xe11d48, { roughness: 0.3, clearcoat: 0.6 }),
      );
      steak.scale.set(1.25, 1, 0.82);
      steak.position.set(-0.1, -0.22, 0.05);
      root.add(steak);

      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.3, 18),
        mat(0xfff1f2, { roughness: 0.25 }),
      );
      bone.position.set(-0.32, -0.21, 0.08);
      root.add(bone);

      const knife = new THREE.Group();
      const blade = new THREE.Mesh(
        new RoundedBoxGeometry(0.86, 0.38, 0.04, 2, 0.015),
        mat(0xf8fafc, { metalness: 0.95, roughness: 0.1 }),
      );
      knife.add(blade);
      const grip = new THREE.Mesh(
        new RoundedBoxGeometry(0.55, 0.14, 0.09, 3, 0.03),
        mat(0x1e293b, { roughness: 0.35 }),
      );
      grip.position.set(-0.62, 0.08, 0);
      knife.add(grip);
      knife.position.set(0.35, 0.45, 0.2);
      knife.rotation.z = -0.35;
      root.add(knife);
      orbiters.push(knife);
      break;
    }

    default: {
      addPedestalAndSparks(root, 0x38bdf8, orbiters);

      const wall = new THREE.Mesh(
        new RoundedBoxGeometry(1.55, 1.15, 1.05, 4, 0.08),
        mat(0xf8fafc, { roughness: 0.24 }),
      );
      wall.position.set(-0.22, -0.18, 0);
      root.add(wall);

      const base = new THREE.Mesh(
        new RoundedBoxGeometry(1.72, 0.14, 1.18, 3, 0.04),
        mat(0x334155, { roughness: 0.35 }),
      );
      base.position.set(-0.22, -0.8, 0);
      root.add(base);

      const stripeCols = [0xf59e0b, 0xffffff, 0xf59e0b, 0xffffff, 0xf59e0b];
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(
          new RoundedBoxGeometry(0.33, 0.28, 1.24, 3, 0.04),
          mat(stripeCols[i], { roughness: 0.25 }),
        );
        s.position.set(-0.88 + i * 0.33, 0.5, 0.05);
        s.rotation.x = 0.22;
        root.add(s);
      }

      const windowGlass = new THREE.Mesh(
        new RoundedBoxGeometry(0.68, 0.55, 0.08, 3, 0.03),
        mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.5, roughness: 0.08, clearcoat: 1 }),
      );
      windowGlass.position.set(0.08, -0.12, 0.52);
      root.add(windowGlass);

      const door = new THREE.Mesh(
        new RoundedBoxGeometry(0.38, 0.72, 0.08, 3, 0.03),
        mat(0x10b981, { roughness: 0.25 }),
      );
      door.position.set(-0.62, -0.36, 0.52);
      root.add(door);

      const bag = new THREE.Group();
      const bBody = new THREE.Mesh(
        new RoundedBoxGeometry(0.56, 0.68, 0.3, 4, 0.05),
        mat(0x10b981, { roughness: 0.2, clearcoat: 0.7 }),
      );
      bag.add(bBody);
      const bHandle = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.035, 14, 24, Math.PI),
        mat(0xfde047, { metalness: 0.75, roughness: 0.18 }),
      );
      bHandle.position.y = 0.34;
      bag.add(bHandle);
      bag.position.set(0.98, -0.15, 0.3);
      root.add(bag);
      orbiters.push(bag);
      break;
    }
  }

  return { root, orbiters, spinners };
}

export const Rubro3DCanvas: React.FC<Rubro3DCanvasProps> = ({ artKey }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setClearColor(0x000000, 0);

    const w = el.clientWidth || 340;
    const h = el.clientHeight || 220;
    renderer.setSize(w, h);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();

    // Reflejos de estudio reales sobre vidrio, oro y metal
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
    camera.position.set(0, 0.48, 5.25);
    camera.lookAt(0, -0.05, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(3.5, 5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfef08a, 1.1);
    rimLight.position.set(-3, 3, -4);
    scene.add(rimLight);

    const { root, orbiters, spinners } = buildRubroScene(artKey);
    scene.add(root);

    const baseYs = orbiters.map((o) => o.position.y);
    let frameId = 0;
    const clock = new THREE.Clock();

    const onMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerRef.current.x = Math.max(-1.2, Math.min(1.2, nx));
      pointerRef.current.y = Math.max(-1.2, Math.min(1.2, ny));
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const animate = () => {
      const t = clock.getElapsedTime();
      const targetRotY = Math.sin(t * 0.72) * 0.36 + pointerRef.current.x * 0.22;
      const targetRotX = Math.sin(t * 0.5) * 0.06 + pointerRef.current.y * 0.12;
      root.rotation.y += (targetRotY - root.rotation.y) * 0.06;
      root.rotation.x += (targetRotX - root.rotation.x) * 0.06;
      root.position.y = Math.sin(t * 1.4) * 0.08;

      orbiters.forEach((o, idx) => {
        o.position.y = baseYs[idx] + Math.sin(t * 2.1 + idx * 1.3) * 0.09;
        o.rotation.y += 0.012;
      });
      spinners.forEach((s) => {
        s.rotation.z += 0.014;
      });

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const ro = new ResizeObserver(() => {
      if (!el) return;
      const nw = el.clientWidth || 340;
      const nh = el.clientHeight || 220;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      envRT.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [artKey]);

  if (webglFailed) return null;

  return <div ref={containerRef} className="w-full h-full" />;
};
