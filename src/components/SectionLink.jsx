import { Link, useLocation } from 'react-router-dom';

// Enlace a una sección de la home (tarea 31). En la home es un ancla nativo (#id: scroll suave + scroll-margin);
// desde otra página navega a "/#id" y ScrollManager hace el scroll al llegar.
export default function SectionLink({ id, children, ...rest }) {
  const { pathname } = useLocation();
  if (pathname === '/') {
    return (
      <a href={`#${id}`} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={{ pathname: '/', hash: `#${id}` }} {...rest}>
      {children}
    </Link>
  );
}
