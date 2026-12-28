class Node:
    def __init__(self, val, next_node=None):
        self.val = val
        self.next = next_node

def chain(values):
    head = None
    for value in reversed(values):
        head = Node(value, head)
    return head

def values_of(head):
    values, seen = [], set()
    while head is not None:
        if not isinstance(head, Node):
            raise TypeError("Return the head node, not a list of values.")
        if id(head) in seen:
            raise ValueError("The returned chain contains a cycle.")
        seen.add(id(head))
        values.append(head.val)
        head = head.next
    return values
