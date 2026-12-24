import styles from './SearchBar.module.css'

type SearchBarProps = {
  searchValue: string
  placeholderText: string
  handleSearch: (value: string) => void
}

export const SearchBar = ({ handleSearch, placeholderText, searchValue }: SearchBarProps) => (
  <input
    type="search"
    className={styles.search}
    aria-label="Search posts"
    onChange={(event) => handleSearch(event.target.value)}
    placeholder={placeholderText}
    value={searchValue}
  />
)
