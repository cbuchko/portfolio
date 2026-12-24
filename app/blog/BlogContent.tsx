'use client'

import { useMemo, useState } from 'react'
import { SearchBar } from '../components/SearchBar'
import { PostRow, PostSummary } from '../components/site/PostRow'
import styles from './blog.module.css'

const FILTERS = [
  { label: 'All', value: undefined },
  { label: 'Survivor', value: 'survivor' },
  { label: 'TV Reviews', value: 'tv' },
]

export const BlogContent = ({ posts }: { posts: PostSummary[] }) => {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string | undefined>(undefined)

  const years = useMemo(() => {
    const wanted = search.trim().toLowerCase()
    const groups = new Map<string, PostSummary[]>()
    posts.forEach((post) => {
      if (filter && post.category !== filter) return
      if (!`${post.title} ${post.excerpt}`.toLowerCase().includes(wanted)) return
      const year = post.publishDate.slice(0, 4)
      groups.set(year, [...(groups.get(year) ?? []), post])
    })
    return [...groups]
  }, [posts, filter, search])

  return (
    <div className={styles.list}>
      <div className={styles.controls}>
        <div className={styles.filters} role="group" aria-label="Show">
          {FILTERS.map(({ label, value }) => (
            <button
              key={label}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <SearchBar searchValue={search} handleSearch={setSearch} placeholderText="Search..." />
      </div>
      {years.map(([year, inYear]) => (
        <section key={year} className={styles.year}>
          <h2>{year}</h2>
          <ul>
            {inYear.map((post) => (
              <PostRow key={post.slug} post={post} />
            ))}
          </ul>
        </section>
      ))}
      {years.length === 0 && (
        <p className={styles.nothing}>{`Uh... there's nothing here... sorry!`}</p>
      )}
    </div>
  )
}
