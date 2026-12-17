import { useState } from 'react';
import { Search, Send } from 'lucide-react';
import type { Contact, PeerTransfer } from '../types/transfer';
import { formatShortDate, searchContacts } from '../utils/transferLogic';
import { ContactAvatar } from './ContactAvatar';

interface ContactsDirectoryScreenProps {
  contacts: Contact[];
  transfers: PeerTransfer[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onSendToContact: (contact: Contact) => void;
}

export function ContactsDirectoryScreen({
  contacts,
  transfers,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onSendToContact,
}: ContactsDirectoryScreenProps) {
  const [query, setQuery] = useState('');
  const filtered = searchContacts(contacts, query);

  return (
    <section
      aria-labelledby="contacts-heading"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            id="contacts-heading"
            className="text-xl font-display font-bold text-slate-900"
          >
            Contacts
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Select anyone in your network to start an instant peer-to-peer transfer.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <label htmlFor="directory-search" className="sr-only">
            Search contacts directory
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="directory-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, $handle, or email"
            className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-16 text-center space-y-2">
          <p className="text-base font-display font-semibold text-slate-900">
            No contacts found
          </p>
          <p className="text-sm text-slate-500">
            Try searching by a different name, handle, or phone number.
          </p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {filtered.map((contact) => {
              const transferCount =
                typeof contact.transferCount === 'number'
                  ? contact.transferCount
                  : transfers.filter((tx) => tx.contactId === contact.id).length;

              return (
                <li
                  key={contact.id}
                  className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <ContactAvatar
                      name={contact.name}
                      initials={contact.initials}
                      avatarUrl={contact.avatarUrl}
                      accentTone={contact.accentTone}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {contact.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        <span className="font-mono">{contact.handle}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{contact.email}</span>
                        {contact.lastSentIso && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>Last activity {formatShortDate(contact.lastSentIso)}</span>
                          </>
                        )}
                        {transferCount > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{transferCount} transfers</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSendToContact(contact)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50 text-xs font-medium text-slate-800 hover:text-emerald-800 transition-colors shrink-0 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Send</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {hasMore && onLoadMore && (
            <div className="p-4 border-t border-slate-100 flex justify-center">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMore}
                className="px-5 py-2.5 min-h-[44px] rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors disabled:opacity-50"
              >
                {loadingMore ? 'Loading more contacts...' : 'Load more contacts'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
