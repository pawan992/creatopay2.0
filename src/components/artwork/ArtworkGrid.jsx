import ArtworkCard from './ArtworkCard';

export default function ArtworkGrid({ artworks, actionLabel = 'View Details' }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {artworks.map((artwork) => (
        <ArtworkCard key={artwork.id} artwork={artwork} actionLabel={actionLabel} />
      ))}
    </div>
  );
}