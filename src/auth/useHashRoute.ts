import { useCallback, useEffect, useState } from 'react';

export type Route = 'year' | 'ranked' | 'admin';

function current(): Route {
  const h = window.location.hash.slice(1);
  return h === 'ranked' || h === 'admin' ? h : 'year';
}

/** Routes on the URL hash (#year, #ranked, #admin), so links and the back button keep the view. */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(current);
  useEffect(() => {
    const onChange = () => {
      setRoute(current());
    };
    window.addEventListener('hashchange', onChange);
    return () => {
      window.removeEventListener('hashchange', onChange);
    };
  }, []);
  const navigate = useCallback((r: Route) => {
    window.location.hash = r;
  }, []);
  return [route, navigate];
}
