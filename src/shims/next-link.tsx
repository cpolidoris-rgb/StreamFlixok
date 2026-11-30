import React from 'react';

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
}

export default function Link({ href, children, className, onClick, ...props }: LinkProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (!e.defaultPrevented && !props.target && !href.startsWith('http')) {
      e.preventDefault();
      const prevPath = window.location.pathname;
      window.history.pushState({}, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
      if (window.location.pathname !== prevPath && !href.includes('#')) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  };

  return (
    <a href={href} className={className} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}
