"""Turn the Figma SVG exports into React icon components using currentColor."""
import re, sys, pathlib
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
names = {
 'icon-search':'Search','icon-heart-nav':'HeartFilled','icon-cart-nav':'CartFilled','icon-cart':'Cart',
 'icon-chevron-right':'ChevronRight','icon-heart':'Heart','icon-star-filled':'Star','icon-minus':'Minus',
 'icon-plus':'Plus','icon-badge-hot':'Flame','icon-badge-new':'Sparkles','icon-arrow-left':'ArrowLeft',
 'icon-arrow-right':'ArrowRight','icon-location':'Location','icon-star-large':'StarLarge',
 'icon-thumbs-up':'ThumbsUp','icon-tick':'Tick','icon-bread':'Bread','icon-send':'Send',
 'chevron-down':'ChevronDown','scale':'Scale','plant':'Plant','organic':'Leaf','hand':'HandIcon','clock':'Clock',
 'shopping-bag':'ShoppingBag','bread-sm':'BreadLoaf','call':'Phone','mail':'Mail','navigation':'Navigation',
 'map-pin-lg':'MapPin','calendar':'Calendar','tick-lg':'Check','home':'Store','step-whisk':'Whisk',
 'step-mortar':'Bowl','step-sun':'Sun','step-oven':'Oven','map-store':'Shop','map-gps':'Gps',
}
def jsx(attrs):
    return re.sub(r'([a-z]+)-([a-z])', lambda m: m.group(1)+m.group(2).upper(), attrs)
parts = ['// Generated from Figma exports (scripts/svg-to-icons.py). Colors use currentColor.',
         'import type { SVGProps } from "react";','',
         'type IconProps = SVGProps<SVGSVGElement> & { size?: number };','']
for stem, comp in names.items():
    svg = (src/f'{stem}.svg').read_text()
    m = re.search(r'<svg width="(\d+)" height="(\d+)" viewBox="([^"]+)"', svg)
    w, h, vb = m.groups()
    inner = re.sub(r'^.*?<svg[^>]*>\s*', '', svg, flags=re.S)
    inner = re.sub(r'\s*</svg>\s*$', '', inner)
    # drop clip-path wrappers (only used to clip to the icon box)
    inner = re.sub(r'<g clip-path="[^"]*">\s*', '', inner); inner = re.sub(r'</g>\s*', '', inner)
    inner = re.sub(r'<defs>.*?</defs>\s*', '', inner, flags=re.S)
    inner = re.sub(r'(fill|stroke)="#[0-9A-Fa-f]{6}"', r'\1="currentColor"', inner)
    inner = jsx(inner).strip().replace('\n', '\n      ')
    parts.append(f'export function {comp}({{ size, ...props }}: IconProps) {{')
    parts.append(f'  return (\n    <svg width={{size ?? {w}}} height={{size ?? {h}}} viewBox="{vb}" fill="none" aria-hidden="true" {{...props}}>')
    parts.append(f'      {inner}\n    </svg>\n  );\n}}\n')
out.write_text('\n'.join(parts))
print('wrote', out, len(names))
