// Shared by the standalone Pages builds. up-all syncs this file to each repository.
import {readFileSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

export function writeSitemap(root, pages) {
  const dir = root instanceof URL ? root : pathToFileURL(resolve(root) + '/')
  const read = name => readFileSync(new URL(name, dir), 'utf8')
  const host = read('CNAME').trim()
  if (!/^(?:jobs|statics|llm|features)\.bussei\.jp$/.test(host)) throw Error('Unexpected CNAME: ' + host)
  const origin = 'https://' + host
  const entries = []
  for (const file of new Set(pages)) {
    // Only explicitly published directory indexes, never widgets, JSON or private files.
    if (!/^(?:[a-z0-9_-]+\/)*index\.html$/.test(file)) throw Error('Unexpected page: ' + file)
    const head = read(file).split(/<\/head>/i, 1)[0]
    if (/<meta\b[^>]*\bnoindex\b/i.test(head)) continue
    const url = origin + '/' + file.slice(0, -'index.html'.length)
    const canonical = head.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0]
    if (canonical && canonical.match(/\bhref=["']([^"']+)["']/i)?.[1] !== url)
      throw Error('Unexpected canonical URL for ' + file)
    entries.push('  <url><loc>' + url + '</loc></url>')
  }
  if (!entries.length) throw Error('No indexable pages for ' + host)
  writeFileSync(new URL('sitemap.xml', dir), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries, '</urlset>', ''
  ].join('\n'))
  writeFileSync(new URL('robots.txt', dir), 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n')
}
