// 站点配置：纯数据在 site.json（构建脚本 / postbuild 也要读取），这里只补充类型与辅助函数。
// 修改站点名、昵称、社交链接、版权许可、每页文章数等，都只改 site.json。
import rawSite from './site.json'

export interface NavItem {
  label: string
  to: string
}

export interface SocialLink {
  name: string
  icon: string
  url: string
}

export interface SiteConfig {
  name: string
  title: string
  description: string
  siteUrl: string
  avatar: string
  pageSize: number
  profile: {
    name: string
    location: string
    followText: string
    followUrl: string
  }
  nav: NavItem[]
  github: string
  social: SocialLink[]
  license: {
    enabled: boolean
    name: string
    url: string
  }
  footer: {
    copyright: string
    poweredBy: string
  }
}

export const site = rawSite as SiteConfig

export function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith('mailto:')
}
