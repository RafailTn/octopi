"""Travel to a resident's island location, then use the room's real controls."""


def interact_inside(page, person, furniture=False):
    room = page.locator(f'.interior-room[data-resident="{person}"]')
    room.wait_for()
    assert not page.locator('.world-dialog').is_visible(), person
    room.locator('.interior-furniture' if furniture else '.interior-person').tap()
    page.wait_for_selector('.world-dialog:visible')


def visit_resident(page, person, furniture=False):
    inside = page.evaluate("""id => {
        const w = window.__octopi.world;
        const door = w.entrance(id), outside = w.find('resident', id);
        if (Boolean(door) === Boolean(outside)) throw Error('Expected exactly one location for ' + id);
        w.travel(door || outside);
        return Boolean(door);
    }""", person)
    if inside:
        interact_inside(page, person, furniture)
    else:
        assert not furniture, person
        page.wait_for_selector('.world-dialog:visible')
    return inside


def leave_building(page, person):
    # Closing a conversation, desk or puzzle returns focus to the same room.
    room = page.locator(f'.interior-room[data-resident="{person}"]')
    room.locator('.interior-exit').click()
    room.wait_for(state='detached')
    assert not page.evaluate('window.__octopi.world.dialogOpen()')
