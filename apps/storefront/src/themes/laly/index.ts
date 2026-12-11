import type { ThemeSlots } from "@lib/theme/contract"

import Footer from "./components/footer"
import Header from "./components/header"
import Hero from "./components/hero"
import Logo from "./components/logo"
import ProductCard from "./components/product-card"

// Type-checks this theme against the contract on every build. The app itself
// imports each slot by path (@theme/components/...), not from here.
export const slots = { Logo, ProductCard, Header, Hero, Footer } satisfies ThemeSlots
