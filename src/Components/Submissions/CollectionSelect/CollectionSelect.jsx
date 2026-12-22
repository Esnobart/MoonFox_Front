import { useEffect, useId, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import CreatableSelect from 'react-select/creatable';
import { fetchSubmissionCollections } from '../../../../redux/submissions/operations.js';
import { MAX_COLLECTION_NAME_LENGTH, normalizeCollectionName } from '../../../../redux/submissions/utils.js';
import css from './CollectionSelect.module.css';

const emptyPage = () => ({ query: '', items: [], page: 0, totalPages: 0, loading: false, error: null });
const classes = {
  valueContainer: () => css.valueContainer,
  input: () => css.input,
  singleValue: () => css.value,
  placeholder: () => css.placeholder,
  dropdownIndicator: () => css.indicator,
  clearIndicator: () => css.indicator,
  loadingIndicator: () => css.indicator,
  menu: () => css.menu,
  menuList: () => css.menuList,
  option: ({ isSelected, isFocused }) => `${css.option} ${isSelected ? css.selected : isFocused ? css.highlighted : ''}`,
  noOptionsMessage: () => css.message,
  loadingMessage: () => css.message,
};

export default function CollectionSelect({ value, onChange, onBlur, inputRef, initialCollection, disabled, error, direct = false }) {
  const dispatch = useDispatch();
  const id = useId();
  const [input, setInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [result, setResult] = useState(emptyPage);
  const [selected, setSelected] = useState(null);
  const [retry, setRetry] = useState(0);
  const moreRequest = useRef(null);
  const query = input.trim().slice(0, 100);

  useEffect(() => {
    if (!menuOpen || disabled) return;
    let active = true;
    let request;
    const timer = setTimeout(() => {
      setResult({ ...emptyPage(), query, loading: true });
      request = dispatch(fetchSubmissionCollections({ search: query, page: 1, limit: 30 }));
      request.unwrap().then((page) => {
        if (active) setResult({ ...page, query, loading: false, error: null });
      }).catch((failure) => {
        if (active) setResult({ ...emptyPage(), query, error: failure.message || 'Could not load collections.' });
      });
    }, query ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
      request?.abort();
      moreRequest.current?.abort();
      moreRequest.current = null;
    };
  }, [dispatch, query, menuOpen, disabled, retry]);

  const loadMore = async () => {
    if (moreRequest.current || result.loading || result.query !== query || result.page >= result.totalPages) return;
    const request = dispatch(fetchSubmissionCollections({ search: query, page: result.page + 1, limit: 30 }));
    moreRequest.current = request;
    setResult((current) => ({ ...current, loading: true, error: null }));
    try {
      const next = await request.unwrap();
      if (moreRequest.current !== request) return;
      setResult((current) => {
        const items = new Map(current.items.map((item) => [item._id, item]));
        next.items.forEach((item) => items.set(item._id, item));
        return { ...next, query, items: [...items.values()], loading: false, error: null };
      });
    } catch (failure) {
      if (moreRequest.current === request) setResult((current) => ({ ...current, loading: false, error: failure.message || 'Could not load more collections.' }));
    } finally {
      if (moreRequest.current === request) moreRequest.current = null;
    }
  };

  const options = result.query === query ? result.items : [];
  const proposedName = value?.newCollectionName;
  const current = proposedName ? { newCollectionName: proposedName, name: proposedName } : options.find((item) => item._id === value)
    || (initialCollection?._id === value ? initialCollection : null)
    || (selected?._id === value ? selected : null)
    || (value ? { _id: value, name: 'Selected collection' } : null);
  const loading = menuOpen && (result.loading || result.query !== query || (!result.page && !result.error));
  const message = error || result.error;

  return (
    <div className={css.field}>
      <label htmlFor={`${id}-input`}>Collection</label>
      <CreatableSelect
        ref={inputRef}
        inputId={`${id}-input`}
        instanceId={id}
        value={current}
        inputValue={input}
        options={options}
        getOptionLabel={(option) => option.name}
        getOptionValue={(option) => option._id || 'new:' + option.newCollectionName}
        getNewOptionData={(text) => ({ name: normalizeCollectionName(text), newCollectionName: normalizeCollectionName(text), __isNew__: true })}
        formatOptionLabel={(option, { context }) => option.newCollectionName && context === 'menu'
          ? (direct ? 'Create collection: ' : 'Propose new collection: ') + option.name : option.name}
        isValidNewOption={(text, _value, available) => {
          const name = normalizeCollectionName(text);
          return name.length > 0 && name.length <= MAX_COLLECTION_NAME_LENGTH && !available.some((option) => normalizeCollectionName(option.name).toLowerCase() === name.toLowerCase());
        }}
        onCreateOption={(text) => {
          onChange({ newCollectionName: normalizeCollectionName(text) });
          setSelected(null); setMenuOpen(false); setInput('');
        }}
        createOptionPosition="last"
        isClearable
        onChange={(option) => { setSelected(option); onChange(option?._id || ''); }}
        onInputChange={(text) => setInput(text.slice(0, MAX_COLLECTION_NAME_LENGTH))}
        onBlur={onBlur}
        onMenuOpen={() => setMenuOpen(true)}
        onMenuClose={() => { setMenuOpen(false); setInput(''); }}
        onMenuScrollToBottom={loadMore}
        menuIsOpen={menuOpen && !disabled}
        menuPlacement="auto"
        maxMenuHeight={240}
        isDisabled={disabled}
        isLoading={loading}
        isSearchable
        filterOption={null}
        placeholder="Choose a collection or enter a new name..."
        loadingMessage={() => 'Loading collections...'}
        noOptionsMessage={() => result.error ? 'Could not load collections' : 'No collections found'}
        aria-invalid={!!error}
        aria-describedby={[id + '-hint', message && id + '-error'].filter(Boolean).join(' ')}
        unstyled
        classNames={{ ...classes, control: ({ isFocused, isDisabled }) => `${css.control} ${isFocused ? css.focused : ''} ${isDisabled ? css.disabled : ''} ${error ? css.invalid : ''}` }}
      />
      <p className={css.hint} id={id + '-hint'}>{direct ? 'New collections are created when you save this product.' : 'New collections are created after an administrator approves the product.'}</p>
      {message && (
        <p className={css.error} id={`${id}-error`} role="alert">
          {message}{' '}
          {result.error && <button type="button" className={css.retry} disabled={disabled} onClick={() => { setRetry((count) => count + 1); setMenuOpen(true); }}>Try again</button>}
        </p>
      )}
    </div>
  );
}
