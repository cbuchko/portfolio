'use client'

import { useMemo, useState } from 'react'
import { SearchBar } from '../components/SearchBar'
import { Rows, Section } from '../components/site/Page'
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
    <>
      <div className={styles.controls}>
        <SearchBar searchValue={search} handleSearch={setSearch} placeholderText="Search..." />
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
      </div>
      <div className={styles.years}>
        {years.map(([year, inYear]) => (
          <Section key={year} title={year}>
            <Rows>
              {inYear.map((post) => (
                <PostRow key={post.slug} post={post} />
              ))}
            </Rows>
          </Section>
        ))}
        {years.length === 0 && (
          <p className={styles.nothing}>{`Uh... there's nothing here... sorry!`}</p>
        )}
      </div>
    </>
  )
}
