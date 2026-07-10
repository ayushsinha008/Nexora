import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Event from '../models/Event';
import { getWorkspaceMembership } from '../utils/workspaceAuth';

export const getEvents = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;
    const wsId = String(workspaceId);
    const workspace = await getWorkspaceMembership(wsId, req.user._id);
    if (!workspace) {
      return res.status(403).json({ message: 'Not authorized to view events in this workspace' });
    }

    const events = await Event.find({ workspace: workspaceId }).populate('createdBy', 'name avatar');
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching events' });
  }
};

export const createEvent = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId, title, description, startTime, endTime } = req.body;

    const workspace = await getWorkspaceMembership(workspaceId, req.user._id);
    if (!workspace) {
      return res.status(403).json({ message: 'Not authorized to create events in this workspace' });
    }

    const event = await Event.create({
      workspace: workspaceId,
      title,
      description,
      startTime,
      endTime,
      createdBy: req.user._id,
      attendees: [req.user._id],
    });

    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: 'Error creating event' });
  }
};

export const deleteEvent = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const workspace = await getWorkspaceMembership(event.workspace.toString(), req.user._id);
    if (!workspace) {
      return res.status(403).json({ message: 'Not authorized to delete this event' });
    }

    await Event.findByIdAndDelete(id);
    res.json({ message: 'Event deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting event' });
  }
};
