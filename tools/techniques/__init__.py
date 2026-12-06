def t(id, name, cat, what, use, avoid, how, ev, dom):
    return dict(id=id, name=name, cat=cat, what=what, use=use, avoid=avoid, how=how, ev=ev,
                dom=[d.strip() for d in dom.split(",") if d.strip()])
