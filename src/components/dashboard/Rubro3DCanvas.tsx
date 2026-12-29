import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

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
  } = {},
) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: opts.metalness ?? 0.12,
    roughness: opts.roughness ?? 0.35,
    clearcoat: opts.clearcoat ?? 0.35,
    clearcoatRoughness: 0.2,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

function buildRubroScene(artKey: string): {
  root: THREE.Group;
  orbiters: THREE.Object3D[];
} {
  const root = new THREE.Group();
  const orbiters: THREE.Object3D[] = [];

  switch (artKey) {
    case 'hardware': {
      // Caja de herramientas roja 3D
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.72, 1.05),
        mat(0xea580c, { roughness: 0.3, clearcoat: 0.5 }),
      );
      box.position.set(-0.25, -0.58, 0);
      root.add(box);

      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.82, 0.18, 1.12),
        mat(0xc2410c, { roughness: 0.28 }),
      );
      lid.position.set(-0.25, -0.18, 0);
      root.add(lid);

      const latch = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.16, 0.08),
        mat(0xfacc15, { metalness: 0.6, roughness: 0.2 }),
      );
      latch.position.set(-0.25, -0.22, 0.56);
      root.add(latch);

      // Casco de seguridad 3D encima
      const helmet = new THREE.Group();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.66, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.54),
        mat(0xfbbf24, { roughness: 0.18, clearcoat: 0.8 }),
      );
      helmet.add(dome);
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.76, 0.07, 32),
        mat(0xf59e0b, { roughness: 0.22, clearcoat: 0.7 }),
      );
      brim.position.y = -0.02;
      helmet.add(brim);
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.14, 1.18),
        mat(0xfef08a, { roughness: 0.2 }),
      );
      ridge.position.y = 0.55;
      helmet.add(ridge);
      helmet.position.set(-0.25, 0.16, 0.06);
      helmet.rotation.z = -0.12;
      root.add(helmet);

      // Llave inglesa metálica 3D flotando a la derecha
      const wrench = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 1.45, 0.1),
        mat(0xe2e8f0, { metalness: 0.88, roughness: 0.18 }),
      );
      wrench.add(shaft);
      const headTop = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.08, 16, 28, Math.PI * 1.45),
        mat(0xf8fafc, { metalness: 0.9, roughness: 0.15 }),
      );
      headTop.position.y = 0.75;
      headTop.rotation.z = 0.5;
      wrench.add(headTop);
      const headBot = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.07, 16, 28),
        mat(0xf8fafc, { metalness: 0.9, roughness: 0.15 }),
      );
      headBot.position.y = -0.75;
      wrench.add(headBot);
      wrench.position.set(1.05, 0.15, 0.25);
      wrench.rotation.z = -0.45;
      root.add(wrench);
      orbiters.push(wrench);

      // Martillo 3D a la izquierda
      const hammer = new THREE.Group();
      const hHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.08, 1.2, 16),
        mat(0x92400e, { roughness: 0.5 }),
      );
      hammer.add(hHandle);
      const hHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.24, 0.24),
        mat(0xcbd5e1, { metalness: 0.9, roughness: 0.18 }),
      );
      hHead.position.y = 0.56;
      hammer.add(hHead);
      hammer.position.set(-1.32, 0.18, 0.2);
      hammer.rotation.z = 0.4;
      root.add(hammer);
      orbiters.push(hammer);
      break;
    }

    case 'shoes': {
      // Caja naranja 3D inclinada detrás
      const box = new THREE.Group();
      const bBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.75, 1.15),
        mat(0xf97316, { roughness: 0.35 }),
      );
      box.add(bBody);
      const bLid = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.18, 1.22),
        mat(0xffedd5, { roughness: 0.3 }),
      );
      bLid.position.y = 0.42;
      box.add(bLid);
      box.position.set(-0.25, -0.58, -0.25);
      box.rotation.y = 0.25;
      root.add(box);

      // Zapatilla deportiva 3D flotando
      const sneaker = new THREE.Group();
      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, 0.28, 0.78),
        mat(0xffffff, { roughness: 0.2, clearcoat: 0.6 }),
      );
      sole.position.set(0, -0.22, 0);
      sneaker.add(sole);

      const airBubble = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.12, 0.8),
        mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.15 }),
      );
      airBubble.position.set(-0.45, -0.22, 0);
      sneaker.add(airBubble);

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.56, 0.72),
        mat(0x7c3aed, { roughness: 0.3, clearcoat: 0.4 }),
      );
      upper.position.set(-0.25, 0.18, 0);
      sneaker.add(upper);

      const toe = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 24, 18),
        mat(0x8b5cf6, { roughness: 0.3, clearcoat: 0.45 }),
      );
      toe.scale.set(1.55, 0.72, 0.98);
      toe.position.set(0.45, 0.04, 0);
      sneaker.add(toe);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.33, 0.35, 0.38, 24),
        mat(0xc084fc, { roughness: 0.35 }),
      );
      collar.position.set(-0.56, 0.52, 0);
      sneaker.add(collar);

      // Franja dorada lateral
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.1, 0.76),
        mat(0xfacc15, { metalness: 0.45, roughness: 0.2 }),
      );
      stripe.position.set(0.05, 0.06, 0);
      stripe.rotation.z = -0.14;
      sneaker.add(stripe);

      sneaker.position.set(0.15, 0.22, 0.22);
      sneaker.rotation.set(0.15, -0.35, 0.14);
      root.add(sneaker);
      orbiters.push(sneaker);
      break;
    }

    case 'minimarket': {
      // Estantería 3D con productos
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 1.7, 0.55),
        mat(0xf8fafc, { roughness: 0.3 }),
      );
      shelf.position.set(-0.45, 0, -0.15);
      root.add(shelf);

      const header = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.24, 0.6),
        mat(0x10b981, { roughness: 0.25 }),
      );
      header.position.set(-0.45, 0.92, -0.15);
      root.add(header);

      const prodColors = [0xf43f5e, 0x3b82f6, 0xf59e0b, 0xec4899, 0x06b6d4, 0x8b5cf6];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const item = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.42, 0.28),
            mat(prodColors[r * 3 + c], { roughness: 0.25, clearcoat: 0.5 }),
          );
          item.position.set(-0.88 + c * 0.43, 0.34 - r * 0.65, 0.18);
          root.add(item);
        }
      }

      // Carrito dorado 3D flotando
      const cart = new THREE.Group();
      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.62, 0.72),
        mat(0xfbbf24, { metalness: 0.35, roughness: 0.25 }),
      );
      cart.add(basket);
      for (const wx of [-0.32, 0.32]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20),
          mat(0x0f172a, { roughness: 0.4 }),
        );
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, -0.44, 0);
        cart.add(wheel);
      }
      cart.position.set(0.85, -0.15, 0.32);
      root.add(cart);
      orbiters.push(cart);

      // Moneda dorada flotando
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.08, 28),
        mat(0xfde047, { metalness: 0.75, roughness: 0.18 }),
      );
      coin.rotation.x = Math.PI / 2;
      coin.position.set(0.92, 0.75, 0.35);
      root.add(coin);
      orbiters.push(coin);
      break;
    }

    case 'electronics': {
      // Laptop 3D
      const laptop = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.1, 1.3),
        mat(0xcbd5e1, { metalness: 0.75, roughness: 0.22 }),
      );
      base.position.y = -0.5;
      laptop.add(base);

      const screenFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.88, 1.22, 0.08),
        mat(0xe2e8f0, { metalness: 0.7, roughness: 0.25 }),
      );
      screenFrame.position.set(0, 0.1, -0.62);
      screenFrame.rotation.x = -0.18;
      laptop.add(screenFrame);

      const screenGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.72, 1.06),
        mat(0x0284c7, { emissive: 0x38bdf8, emissiveIntensity: 0.65, roughness: 0.15 }),
      );
      screenGlow.position.set(0, 0.1, -0.57);
      screenGlow.rotation.x = -0.18;
      laptop.add(screenGlow);

      // Barras 3D saliendo de la pantalla
      const barCols = [0x38bdf8, 0x34d399, 0xfacc15];
      for (let i = 0; i < 3; i++) {
        const bh = 0.28 + i * 0.18;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, bh, 0.12),
          mat(barCols[i], { emissive: barCols[i], emissiveIntensity: 0.35 }),
        );
        bar.position.set(-0.42 + i * 0.42, -0.15 + bh / 2, -0.45);
        laptop.add(bar);
      }

      laptop.position.set(-0.22, 0, 0);
      root.add(laptop);

      // Smartphone 3D flotando
      const phone = new THREE.Group();
      const pBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 1.22, 0.1),
        mat(0x0f172a, { metalness: 0.7, roughness: 0.2 }),
      );
      phone.add(pBody);
      const pScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 1.08, 0.02),
        mat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.7 }),
      );
      pScreen.position.z = 0.05;
      phone.add(pScreen);
      phone.position.set(1.05, 0.1, 0.38);
      phone.rotation.y = -0.35;
      root.add(phone);
      orbiters.push(phone);
      break;
    }

    case 'dermocosmetics': {
      // Frasco de sérum 3D con gotero dorado
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.52, 1.15, 28),
        mat(0xf472b6, { roughness: 0.16, clearcoat: 0.9 }),
      );
      bottle.position.set(-0.45, -0.18, 0);
      root.add(bottle);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.28, 0.24, 24),
        mat(0xfbbf24, { metalness: 0.85, roughness: 0.18 }),
      );
      collar.position.set(-0.45, 0.5, 0);
      root.add(collar);

      const dropper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.38, 20),
        mat(0x1e293b, { roughness: 0.4 }),
      );
      dropper.position.set(-0.45, 0.78, 0);
      root.add(dropper);

      // Tarro de crema 3D
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.52, 0.58, 28),
        mat(0xffffff, { roughness: 0.18, clearcoat: 0.8 }),
      );
      jar.position.set(0.58, -0.46, 0.18);
      root.add(jar);

      const jarCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, 0.18, 28),
        mat(0xfacc15, { metalness: 0.82, roughness: 0.18 }),
      );
      jarCap.position.set(0.58, -0.1, 0.18);
      root.add(jarCap);

      // Gota brillante flotando
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 24, 20),
        mat(0x38bdf8, { roughness: 0.08, clearcoat: 1, emissive: 0x0284c7, emissiveIntensity: 0.25 }),
      );
      drop.scale.set(0.9, 1.35, 0.9);
      drop.position.set(0.65, 0.62, 0.3);
      root.add(drop);
      orbiters.push(drop);
      break;
    }

    case 'pharmacy': {
      // Frasco médico 3D
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.52, 1.18, 28),
        mat(0xffffff, { roughness: 0.2, clearcoat: 0.8 }),
      );
      jar.position.set(-0.45, -0.15, 0);
      root.add(jar);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.28, 24),
        mat(0x0284c7, { roughness: 0.25 }),
      );
      cap.position.set(-0.45, 0.56, 0);
      root.add(cap);

      // Cruz médica 3D esmeralda
      const crossGroup = new THREE.Group();
      const vBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.55, 0.1),
        mat(0x10b981, { emissive: 0x059669, emissiveIntensity: 0.35 }),
      );
      const hBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.18, 0.1),
        mat(0x10b981, { emissive: 0x059669, emissiveIntensity: 0.35 }),
      );
      crossGroup.add(vBar, hBar);
      crossGroup.position.set(-0.45, -0.12, 0.52);
      root.add(crossGroup);

      // Cápsula bicolor 3D flotando
      const capsule = new THREE.Group();
      const half1 = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.26, 0.32, 12, 24),
        mat(0xef4444, { roughness: 0.18, clearcoat: 0.8 }),
      );
      half1.position.y = 0.16;
      capsule.add(half1);
      const half2 = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.26, 0.32, 12, 24),
        mat(0xfbbf24, { roughness: 0.18, clearcoat: 0.8 }),
      );
      half2.position.y = -0.16;
      capsule.add(half2);
      capsule.position.set(0.78, 0.18, 0.28);
      capsule.rotation.z = -0.45;
      root.add(capsule);
      orbiters.push(capsule);
      break;
    }

    case 'liquor': {
      // Botella 3D verde esmeralda
      const bBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.44, 1.05, 28),
        mat(0x059669, { roughness: 0.12, clearcoat: 1 }),
      );
      bBody.position.set(-0.48, -0.25, 0);
      root.add(bBody);

      const bNeck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.22, 0.65, 24),
        mat(0x059669, { roughness: 0.12, clearcoat: 1 }),
      );
      bNeck.position.set(-0.48, 0.56, 0);
      root.add(bNeck);

      const foil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.22, 24),
        mat(0xfbbf24, { metalness: 0.85, roughness: 0.2 }),
      );
      foil.position.set(-0.48, 0.86, 0);
      root.add(foil);

      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.44, 0.48, 28),
        mat(0xfef3c7, { roughness: 0.5 }),
      );
      label.position.set(-0.48, -0.22, 0);
      root.add(label);

      // Copa 3D con bebida rubí
      const glass = new THREE.Group();
      const bowl = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 0.72, 28),
        mat(0xf43f5e, { roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.88 }),
      );
      bowl.rotation.x = Math.PI;
      bowl.position.y = 0.25;
      glass.add(bowl);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.68, 16),
        mat(0xe2e8f0, { metalness: 0.4, roughness: 0.15 }),
      );
      stem.position.y = -0.35;
      glass.add(stem);

      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.38, 0.06, 24),
        mat(0xe2e8f0, { metalness: 0.4, roughness: 0.15 }),
      );
      foot.position.y = -0.7;
      glass.add(foot);

      glass.position.set(0.68, 0.05, 0.24);
      root.add(glass);
      orbiters.push(glass);
      break;
    }

    case 'clothing': {
      // Maniquí + Vestido 3D + Bolsa de boutique
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.9, 16),
        mat(0xe2e8f0, { metalness: 0.85, roughness: 0.2 }),
      );
      stand.position.set(-0.35, -0.5, 0);
      root.add(stand);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.46, 0.08, 24),
        mat(0xffffff, { metalness: 0.7, roughness: 0.2 }),
      );
      base.position.set(-0.35, -0.92, 0);
      root.add(base);

      const skirt = new THREE.Mesh(
        new THREE.ConeGeometry(0.58, 0.88, 28),
        mat(0xf472b6, { roughness: 0.35, clearcoat: 0.4 }),
      );
      skirt.position.set(-0.35, -0.05, 0);
      root.add(skirt);

      const bodice = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.18, 0.55, 24),
        mat(0xdb2777, { roughness: 0.35 }),
      );
      bodice.position.set(-0.35, 0.52, 0);
      root.add(bodice);

      const belt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.1, 24),
        mat(0xfacc15, { metalness: 0.8, roughness: 0.2 }),
      );
      belt.position.set(-0.35, 0.28, 0);
      root.add(belt);

      // Bolsa de compras flotando
      const bag = new THREE.Group();
      const bBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.88, 0.38),
        mat(0xffffff, { roughness: 0.25 }),
      );
      bag.add(bBody);
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.04, 12, 24, Math.PI),
        mat(0xe11d48, { roughness: 0.3 }),
      );
      handle.position.y = 0.44;
      bag.add(handle);
      bag.position.set(0.82, -0.1, 0.25);
      bag.rotation.y = -0.3;
      root.add(bag);
      orbiters.push(bag);
      break;
    }

    case 'restaurant': {
      // Hamburguesa 3D + Taza de café 3D
      const burger = new THREE.Group();
      const bunBot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.64, 0.24, 28),
        mat(0xd97706, { roughness: 0.45 }),
      );
      bunBot.position.y = -0.45;
      burger.add(bunBot);

      const patty = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 0.22, 28),
        mat(0x7c2d12, { roughness: 0.6 }),
      );
      patty.position.y = -0.22;
      burger.add(patty);

      const cheese = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.08, 1.18),
        mat(0xfacc15, { roughness: 0.3 }),
      );
      cheese.position.y = -0.07;
      cheese.rotation.y = 0.35;
      burger.add(cheese);

      const lettuce = new THREE.Mesh(
        new THREE.CylinderGeometry(0.74, 0.74, 0.1, 24),
        mat(0x22c55e, { roughness: 0.4 }),
      );
      lettuce.position.y = 0.03;
      burger.add(lettuce);

      const bunTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mat(0xf59e0b, { roughness: 0.38, clearcoat: 0.4 }),
      );
      bunTop.position.y = 0.08;
      burger.add(bunTop);

      burger.position.set(-0.42, 0.05, 0);
      root.add(burger);

      // Taza de café 3D flotando
      const mug = new THREE.Group();
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.28, 0.62, 24),
        mat(0xffffff, { roughness: 0.18, clearcoat: 0.8 }),
      );
      mug.add(cup);
      const coffee = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24),
        mat(0x78350f, { roughness: 0.2 }),
      );
      coffee.position.y = 0.3;
      mug.add(coffee);
      const ear = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.04, 12, 20, Math.PI),
        mat(0xffffff, { roughness: 0.2 }),
      );
      ear.rotation.z = -Math.PI / 2;
      ear.position.set(0.34, 0, 0);
      mug.add(ear);
      mug.position.set(0.82, -0.05, 0.25);
      root.add(mug);
      orbiters.push(mug);
      break;
    }

    case 'icecream': {
      // Cono 3D + 3 bolas de helado + cereza
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.56, 1.35, 28),
        mat(0xd97706, { roughness: 0.5 }),
      );
      cone.rotation.x = Math.PI;
      cone.position.set(0, -0.45, 0);
      root.add(cone);

      const scoop1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 28, 22),
        mat(0xf472b6, { roughness: 0.22, clearcoat: 0.6 }),
      );
      scoop1.position.set(-0.24, 0.32, 0.12);
      root.add(scoop1);

      const scoop2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 28, 22),
        mat(0x34d399, { roughness: 0.22, clearcoat: 0.6 }),
      );
      scoop2.position.set(0.24, 0.32, -0.08);
      root.add(scoop2);

      const scoop3 = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 28, 22),
        mat(0xfef08a, { roughness: 0.22, clearcoat: 0.6 }),
      );
      scoop3.position.set(0, 0.72, 0);
      root.add(scoop3);

      const cherry = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 16),
        mat(0xdc2626, { roughness: 0.12, clearcoat: 1 }),
      );
      cherry.position.set(0, 1.18, 0);
      root.add(cherry);
      orbiters.push(cherry);
      break;
    }

    case 'bakery': {
      // Pastel 2 pisos 3D + vela brillante + croissant
      const tier1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.78, 0.52, 32),
        mat(0xfde68a, { roughness: 0.4 }),
      );
      tier1.position.set(-0.25, -0.42, 0);
      root.add(tier1);

      const frost1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.79, 0.79, 0.14, 32),
        mat(0xf472b6, { roughness: 0.2, clearcoat: 0.7 }),
      );
      frost1.position.set(-0.25, -0.14, 0);
      root.add(frost1);

      const tier2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.54, 0.42, 32),
        mat(0xfffbeb, { roughness: 0.35 }),
      );
      tier2.position.set(-0.25, 0.12, 0);
      root.add(tier2);

      const frost2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.12, 32),
        mat(0xf43f5e, { roughness: 0.2, clearcoat: 0.7 }),
      );
      frost2.position.set(-0.25, 0.34, 0);
      root.add(frost2);

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.36, 16),
        mat(0x38bdf8, { roughness: 0.25 }),
      );
      candle.position.set(-0.25, 0.58, 0);
      root.add(candle);

      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 16, 12),
        mat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 1.2 }),
      );
      flame.scale.set(0.8, 1.5, 0.8);
      flame.position.set(-0.25, 0.84, 0);
      root.add(flame);
      orbiters.push(flame);

      // Croissant 3D flotando
      const croissant = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.16, 16, 28, Math.PI * 1.15),
        mat(0xd97706, { roughness: 0.35, clearcoat: 0.4 }),
      );
      croissant.position.set(0.9, -0.15, 0.25);
      croissant.rotation.z = -0.3;
      root.add(croissant);
      orbiters.push(croissant);
      break;
    }

    case 'butchery': {
      // Tabla de madera 3D + Corte marmoleado + Cuchillo metálico
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, 0.18, 1.2),
        mat(0xb45309, { roughness: 0.55 }),
      );
      board.position.set(0, -0.45, 0);
      root.add(board);

      const steak = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.65, 0.28, 28),
        mat(0xe11d48, { roughness: 0.35, clearcoat: 0.5 }),
      );
      steak.scale.set(1.25, 1, 0.82);
      steak.position.set(-0.1, -0.22, 0.05);
      root.add(steak);

      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.3, 16),
        mat(0xfff1f2, { roughness: 0.3 }),
      );
      bone.position.set(-0.32, -0.21, 0.08);
      root.add(bone);

      // Cuchillo 3D flotando
      const knife = new THREE.Group();
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.38, 0.04),
        mat(0xf8fafc, { metalness: 0.92, roughness: 0.12 }),
      );
      knife.add(blade);
      const grip = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.14, 0.09),
        mat(0x1e293b, { roughness: 0.4 }),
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
      // Tienda 3D con toldo rayado + vitrina + bolsa de compras flotando
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 1.15, 1.05),
        mat(0xf8fafc, { roughness: 0.28 }),
      );
      wall.position.set(-0.22, -0.18, 0);
      root.add(wall);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 0.14, 1.18),
        mat(0x334155, { roughness: 0.4 }),
      );
      base.position.set(-0.22, -0.8, 0);
      root.add(base);

      // Toldo rayado 3D
      const stripeCols = [0xf59e0b, 0xffffff, 0xf59e0b, 0xffffff, 0xf59e0b];
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(
          new THREE.BoxGeometry(0.33, 0.28, 1.24),
          mat(stripeCols[i], { roughness: 0.3 }),
        );
        s.position.set(-0.88 + i * 0.33, 0.5, 0.05);
        s.rotation.x = 0.22;
        root.add(s);
      }

      // Vitrina brillante
      const windowGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.55, 0.08),
        mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.1, clearcoat: 1 }),
      );
      windowGlass.position.set(0.08, -0.12, 0.52);
      root.add(windowGlass);

      // Puerta
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.72, 0.08),
        mat(0x10b981, { roughness: 0.3 }),
      );
      door.position.set(-0.62, -0.36, 0.52);
      root.add(door);

      // Bolsa esmeralda flotando al costado
      const bag = new THREE.Group();
      const bBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.68, 0.3),
        mat(0x10b981, { roughness: 0.25, clearcoat: 0.6 }),
      );
      bag.add(bBody);
      const bHandle = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.035, 12, 24, Math.PI),
        mat(0xfde047, { metalness: 0.6, roughness: 0.2 }),
      );
      bHandle.position.y = 0.34;
      bag.add(bHandle);
      bag.position.set(0.98, -0.15, 0.3);
      root.add(bag);
      orbiters.push(bag);
      break;
    }
  }

  return { root, orbiters };
}

export const Rubro3DCanvas: React.FC<Rubro3DCanvasProps> = ({ artKey }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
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
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    const w = el.clientWidth || 320;
    const h = el.clientHeight || 200;
    renderer.setSize(w, h);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    camera.position.set(0, 0.45, 5.1);
    camera.lookAt(0, 0, 0);

    // Iluminación de estudio 3D
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3.5, 5, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.9);
    fillLight.position.set(-4, 2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfef08a, 1.1);
    rimLight.position.set(0, 3, -4);
    scene.add(rimLight);

    const { root, orbiters } = buildRubroScene(artKey);
    scene.add(root);

    const baseYs = orbiters.map((o) => o.position.y);
    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();
      root.rotation.y = Math.sin(t * 0.75) * 0.36;
      root.rotation.x = Math.sin(t * 0.5) * 0.06;
      root.position.y = Math.sin(t * 1.4) * 0.08;

      orbiters.forEach((o, idx) => {
        o.position.y = baseYs[idx] + Math.sin(t * 2.1 + idx * 1.3) * 0.1;
        o.rotation.y += 0.012;
      });

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const ro = new ResizeObserver(() => {
      if (!el) return;
      const nw = el.clientWidth || 320;
      const nh = el.clientHeight || 200;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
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
