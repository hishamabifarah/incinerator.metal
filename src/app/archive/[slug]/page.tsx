import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import ArchiveBrowser from "../../../components/ArchiveBrowser";
import SectionHeading from "../../../components/SectionHeading";
import PageLoading from "../../../components/PageLoading";
import {
  collections,
  getCollection,
  getItemsForCollection,
} from "../../../data/archive";

export function generateStaticParams() {
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = getCollection(slug);

  if (!collection) {
    return { title: "Archive" };
  }

  return {
    title: collection.title,
    description: collection.description,
    alternates: {
      canonical: `/archive/${collection.slug}`,
    },
    openGraph: {
      title: collection.title,
      description: collection.description,
      url: `/archive/${collection.slug}`,
      images: collection.image
        ? [{ url: collection.image, alt: `${collection.title} archive artwork` }]
        : undefined,
    },
  };
}

async function CollectionBody({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = getCollection(slug);

  if (!collection) {
    notFound();
  }

  const items = getItemsForCollection(slug);
  const currentIndex = collections.findIndex((c) => c.slug === slug);
  const nextCollection =
    collections[(currentIndex + 1) % collections.length];

  return (
    <>
      <section className={`archive-hero archive-hero-${collection.accent}`}>
        <div className="archive-hero-art" aria-hidden="true">
          <Image
            src={collection.image}
            alt={collection.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 1240px"
          />
        </div>
        <div className="archive-hero-shade" aria-hidden="true" />
        <div className="archive-hero-content">
          <p className="eyebrow">{collection.eyebrow} / INCINERATOR ARCHIVE</p>
          <h1>
            {collection.title}
            <span aria-hidden="true">.</span>
          </h1>
          <p>{collection.description}</p>
          <div className="archive-hero-meta">
            <span>{String(items.length).padStart(2, "0")} ENTRIES</span>
            <span>PERSONAL COLLECTION</span>
          </div>
        </div>
        <div className="archive-hero-index" aria-hidden="true">
          {String(currentIndex + 1).padStart(2, "0")}
        </div>
      </section>

      <section className="archive-content-section">
        <SectionHeading
          eyebrow="THE CATALOGUE"
          title="Browse the collection"
        >
          Search entries, narrow the list by year, and open any card for its
          details.
        </SectionHeading>
        <Suspense fallback={<p className="eyebrow">LOADING CATALOGUE...</p>}>
          <ArchiveBrowser items={items} />
        </Suspense>
      </section>

      {nextCollection && (
        <nav className="archive-next-link" aria-label="Next collection">
          <span>KEEP EXPLORING</span>
          <Link href={`/archive/${nextCollection.slug}`}>
            Next collection <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </nav>
      )}
    </>
  );
}

export default function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main id="main-content" className="page-wrap archive-page">
      <Link className="back-link" href="/">
        <ArrowLeft size={15} aria-hidden="true" /> Back to home
      </Link>

      <Suspense fallback={<PageLoading />}>
        <CollectionBody params={params} />
      </Suspense>
    </main>
  );
}

// import type { Metadata } from "next";
// import Link from "next/link";
// import Image from "next/image";
// import { notFound } from "next/navigation";
// import { Suspense } from "react";
// import PageLoading from "../../../components/PageLoading";
// import { ArrowLeft, ArrowUpRight } from "lucide-react";
// import ArchiveBrowser from "../../../components/ArchiveBrowser";
// import SectionHeading from "../../../components/SectionHeading";
// import { collections, getCollection, getItemsForCollection } from "../../../data/archive";

// // Static generation creates a page for each known collection at build time.
// export function generateStaticParams() {
//   return collections.map((collection) => ({ slug: collection.slug }));
// }

// export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
//   const { slug } = await params;
//   const collection = getCollection(slug);
//   return { title: collection?.title ?? "Archive" };
// }

// async function CollectionContent({ params }: { params: Promise<{ slug: string }> }) {
//   const { slug } = await params;
//   const collection = getCollection(slug);

//   // Unknown collection slugs get a proper 404 rather than an empty page.
//   if (!collection) notFound();

//   const items = getItemsForCollection(slug);

//   return (
//     <div className="page-wrap archive-page">
//       <Link className="back-link" href="/"><ArrowLeft size={15} /> Back to home</Link>

//       <section className={`archive-hero archive-hero-${collection.accent}`}>
//         <div className="archive-hero-art" aria-hidden="true">
//           <Image
//             src={collection.image}
//             alt=""
//             fill
//             priority
//             sizes="(max-width: 768px) 100vw, 1240px"
//           />
//         </div>
//         <div className="archive-hero-shade" />
//         <div className="archive-hero-content">
//           <p className="eyebrow">{collection.eyebrow} / INCINERATOR ARCHIVE</p>
//           <h1>{collection.title}<span>.</span></h1>
//           <p>{collection.description}</p>
//           <div className="archive-hero-meta">
//             <span>{String(items.length).padStart(2, "0")} ENTRIES</span>
//             <span>PERSONAL COLLECTION</span>
//           </div>
//         </div>
//         <div className="archive-hero-index" aria-hidden="true">{String(collections.findIndex((c) => c.slug === slug) + 1).padStart(2, "0")}</div>
//       </section>

//       <section className="archive-content-section">
//         <SectionHeading eyebrow="THE CATALOGUE" title="Browse the collection">
//           Search entries, narrow the list by year, and open any card for its details.
//         </SectionHeading>
//         <ArchiveBrowser items={items} />
//       </section>

//       <div className="archive-next-link">
//         <span>KEEP EXPLORING</span>
//         <Link href={`/archive/${collections[(collections.findIndex((c) => c.slug === slug) + 1) % collections.length].slug}`}>
//           Next collection <ArrowUpRight size={16} />
//         </Link>
//       </div>
//     </div>
//   );
// }

// export default function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
//   return (
//     <Suspense fallback={<PageLoading />}>
//       <CollectionContent params={params} />
//     </Suspense>
//   );
// }