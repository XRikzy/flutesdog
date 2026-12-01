import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@mantine/core";
import { IconPlayerPlay } from "@tabler/icons-react";
import { gsap } from "gsap";
import { Link } from "react-router-dom";
import classes from "./HeroImageRight.module.css";

const pixels = Array.from({ length: 48 }, (_, index) => index);

export const Hero = () => {
  const hero = useRef<HTMLElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const capture = useRef<HTMLImageElement>(null);
  const [imageReady, setImageReady] = useState(false);

  useLayoutEffect(() => {
    const image = capture.current;
    if (image?.complete && image.naturalWidth) setImageReady(true);
  }, []);

  useLayoutEffect(() => {
    const stage = hero.current;
    const image = capture.current;
    if (!imageReady || !stage || !image || !intro.current) return;

    const parts = [...intro.current.children];
    const tiles = stage.querySelectorAll("[data-hero-pixel]");
    const light = stage.querySelector("[data-hero-light]");
    if (!light) return;

    const motion = gsap.matchMedia(stage);
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .fromTo(image, { scale: 1.18, xPercent: 3 }, {
          scale: 1, xPercent: 0, duration: 1.24, ease: "power2.out", clearProps: "transform",
        }, 0)
        .fromTo(tiles, { opacity: 0.97, scale: 1 }, {
          opacity: 0, scale: 0.15, duration: 0.42, stagger: { grid: [6, 8], from: "start", amount: 0.72 },
          clearProps: "opacity,transform",
        }, 0.05)
        .fromTo(light, { opacity: 0.46, xPercent: -115 }, {
          opacity: 0, xPercent: 115, duration: 0.78, ease: "power2.inOut", clearProps: "opacity,transform",
        }, 0.26)
        .fromTo(parts, { y: 22, opacity: 0.7 }, {
          y: 0, opacity: 1, duration: 0.52, stagger: 0.1, clearProps: "transform,opacity",
        }, 0.18);
    });

    return () => motion.revert();
  }, [imageReady]);

  return (
    <section ref={hero} className={classes.hero} aria-labelledby="home-title" data-enter="minecraft">
      <div ref={intro} className={classes.intro}>
        <h1 id="home-title"><span>Clips y capturas de</span> Perro Flautas</h1>
        <p>Guardamos aquí las jugadas y las risas de nuestras partidas. Busca por juego, evento o momento.</p>
        <Button component={Link} to="/clips" className={classes.primary} id="hero-cta-clips"
          leftSection={<IconPlayerPlay size={18} stroke={1.5} aria-hidden="true" />}>
          Explorar clips
        </Button>
      </div>
      <div className={classes.scene}>
        <img
          ref={capture}
          className={classes.capture}
          src="/assets/hero.png"
          alt="Cuatro personajes de Minecraft reunidos en una cueva"
          width={1080}
          height={1065}
          fetchPriority="high"
          onLoad={() => setImageReady(true)}
        />
        <div className={classes.pixels} aria-hidden="true">
          {pixels.map((pixel) => <span key={pixel} data-hero-pixel />)}
        </div>
        <div className={classes.light} data-hero-light aria-hidden="true" />
      </div>
    </section>
  );
};
