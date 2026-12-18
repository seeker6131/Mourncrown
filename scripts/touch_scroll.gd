class_name TouchScroll
## Lists on phones: a finger that lands on a button inside a list must still be able to drag the list.
## Godot stops the event at the button (MOUSE_FILTER_STOP), so the ScrollContainer never sees the drag.
## Here every control inside the list lets the event pass on up to the list (it still gets its own tap),
## including rows added later (shop sheets are rebuilt each time they open).

static func attach(scroll: ScrollContainer) -> void:
	scroll.scroll_deadzone = 14      # a finger tap that moves a little is still a tap (iPhone)
	scroll.mouse_filter = Control.MOUSE_FILTER_STOP
	var fix := func(n: Node) -> void:
		if n is Control and n != scroll and scroll.is_ancestor_of(n) and n.mouse_filter == Control.MOUSE_FILTER_STOP:
			n.mouse_filter = Control.MOUSE_FILTER_PASS
	var hook := func() -> void:
		for n in scroll.find_children("*", "Control", true, false):
			fix.call(n)
		if not scroll.get_tree().node_added.is_connected(fix):
			scroll.get_tree().node_added.connect(fix)
	scroll.tree_entered.connect(hook)
	scroll.tree_exiting.connect(func() -> void:
		if scroll.get_tree().node_added.is_connected(fix):
			scroll.get_tree().node_added.disconnect(fix))
	if scroll.is_inside_tree():
		hook.call()
