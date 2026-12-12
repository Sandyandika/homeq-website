export interface ProjectListingEntry {
  projectId: number;
  projectName: string;
  developerName: string | null;
  location: string;
  clusterName: string | null;
  basePrice: number;
  isPromo: boolean;
  coverPhoto: string | null;
}

export interface ProjectListingCard<T extends ProjectListingEntry> {
  projectId: number;
  projectName: string;
  developerName: string | null;
  location: string;
  minPrice: number;
  maxPrice: number;
  unitCount: number;
  clusters: string[];
  hasPromo: boolean;
  coverPhoto: string | null;
  representative: T;
}

export function groupListingsByProject<T extends ProjectListingEntry>(
  listings: T[]
): ProjectListingCard<T>[] {
  const projects = new Map<number, ProjectListingCard<T>>();

  for (const listing of listings) {
    const project = projects.get(listing.projectId);
    if (!project) {
      projects.set(listing.projectId, {
        projectId: listing.projectId,
        projectName: listing.projectName,
        developerName: listing.developerName,
        location: listing.location,
        minPrice: listing.basePrice,
        maxPrice: listing.basePrice,
        unitCount: 1,
        clusters: listing.clusterName ? [listing.clusterName] : [],
        hasPromo: listing.isPromo,
        coverPhoto: listing.coverPhoto,
        representative: listing,
      });
      continue;
    }

    project.unitCount += 1;
    project.minPrice = Math.min(project.minPrice, listing.basePrice);
    project.maxPrice = Math.max(project.maxPrice, listing.basePrice);
    project.hasPromo ||= listing.isPromo;
    if (!project.coverPhoto && listing.coverPhoto) project.coverPhoto = listing.coverPhoto;
    if (listing.clusterName && !project.clusters.includes(listing.clusterName)) {
      project.clusters.push(listing.clusterName);
    }
  }

  return Array.from(projects.values());
}

export function getUniqueProjectClusterNames(
  listings: { clusterName: string | null }[]
): string[] {
  return Array.from(
    new Set(listings.map((listing) => listing.clusterName).filter((name): name is string => Boolean(name)))
  );
}
