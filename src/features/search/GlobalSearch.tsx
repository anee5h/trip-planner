import { useSearch } from "./hooks/useSearch";
import { SearchDialog } from "./SearchDialog";
export function GlobalSearch() {
  const {
    query,
    setQuery,
    isOpen,
    setIsOpen,
    groups,
    flatItems,
    selectedIndex,
    setSelectedIndex,
    selectItem,
    handleKeyDown,
  } = useSearch(false);

  return (
    <SearchDialog
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      query={query}
      onQueryChange={setQuery}
      groups={groups}
      flatItems={flatItems}
      selectedIndex={selectedIndex}
      onSelect={selectItem}
      onHoverIndex={setSelectedIndex}
      onKeyDown={handleKeyDown}
    />
  );
}
