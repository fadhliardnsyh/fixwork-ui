import { EmptyState, Surface } from './ui'

export function NavigationPlaceholderPage({ title, parent }: { title: string; parent: string }) {
  return <main className="content">
    <div className="area-heading">
      <div>
        <div className="eyebrow">{parent.toLocaleUpperCase('id-ID')}</div>
        <h1>{title}</h1>
        <p>Halaman ini belum tersedia pada demo FixWork.</p>
      </div>
    </div>
    <Surface>
      <EmptyState title="Halaman sedang disiapkan" text={`Navigasi ${title} sudah tersedia. Konten modul ini belum disambungkan ke aplikasi.`} />
    </Surface>
  </main>
}
