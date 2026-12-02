"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Disc3, Headphones, Ticket } from "lucide-react";

import ArchiveItemCard from "./ArchiveItemCard";
import SectionHeading from "./SectionHeading";
import { archiveItems } from "../data/archive";
import type { ArchiveItem } from "../data/archive";

// Fisher-Yates shuffle: returns a randomly ordered copy without changing archiveItems.
function shuffleItems<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

export default function HomeRandomSections() {
  const [featuredItems, setFeaturedItems] = useState<ArchiveItem[]>([]);
  const [spinningVinyl, setSpinningVinyl] = useState<ArchiveItem | null>(null);

  useEffect(() => {
    // Keep the original behaviour: choose four unique archive entries on mount.
    setFeaturedItems(shuffleItems(archiveItems).slice(0, 4));

    // Choose one random record from the vinyl collection on mount.
    const vinylItems = archiveItems.filter(
      (item) => item.collectionSlug === "vinyl"
    );

    setSpinningVinyl(
      vinylItems.length
        ? vinylItems[Math.floor(Math.random() * vinylItems.length)]
        : null
    );
  }, []);

  return (
    <>
      <section className="featured-section section-pad">
        <div className="page-wrap">
          <SectionHeading
            eyebrow="SELECTED FROM THE ARCHIVE"
            title="Filed under: unforgettable."
          >
            Highlights from the archive across shows, keepsakes, and records.
          </SectionHeading>

          <div className="archive-item-grid featured-grid">
            {featuredItems.map((item) => (
              <ArchiveItemCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      <section className="now-spinning-section page-wrap section-pad">
        <div className="spinning-art">
          {spinningVinyl?.image ? (
            <Image
              className="spinning-vinyl-artwork"
              src={spinningVinyl.image}
              alt={`${spinningVinyl.title} vinyl artwork`}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          ) : (
            <div className="record-record">
              <span className="record-label">
                INC
                <br />
                001
              </span>
            </div>
          )}

          <div className="spinning-caption">
            <Headphones size={16} aria-hidden="true" /> FROM THE VINYL VAULT
          </div>
        </div>

        <div className="spinning-copy">
          <p className="eyebrow">SIDE A / NOW SPINNING</p>

          {spinningVinyl ? (
            <>
              <h2>{spinningVinyl.title}</h2>

              {spinningVinyl.subtitle && (
                <p className="spinning-subtitle">{spinningVinyl.subtitle}</p>
              )}

              <p>
                A spotlight pick from the record collection, connecting physical
                wax to the nights and albums that stuck.
              </p>

              <div className="spinning-links">
                <Link
                  className="inline-link"
                  href={`/archive/vinyl/${spinningVinyl.id}`}
                >
                  View this record <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link className="inline-link" href="/archive/vinyl">
                  View vinyl collection <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2>
                Not everything
                <br />
                belongs in a playlist.
              </h2>
              <p>
                Add vinyl records to your archive to bring this section to life.
              </p>
            </>
          )}

          <div className="spinning-meta">
            <span>
              <Disc3 size={15} aria-hidden="true" /> ANALOG OBSESSION
            </span>
            <span>
              <Ticket size={15} aria-hidden="true" /> PERSONAL ARCHIVE
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
