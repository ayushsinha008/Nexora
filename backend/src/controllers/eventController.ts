import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Event from '../models/Event';

export const getEvents = async (req: AuthRequest, res: Response) => {
    try {
        const { workspaceId } = req.params;
        const events = await Event.find({ workspace: workspaceId }).populate('createdBy', 'name avatar');
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching events' });
    }
};

export const createEvent = async (req: AuthRequest, res: Response) => {
    try {
        const { workspaceId, title, description, startTime, endTime } = req.body;
        
        const event = await Event.create({
            workspace: workspaceId,
            title,
            description,
            startTime,
            endTime,
            createdBy: req.user?._id,
            attendees: [req.user?._id]
        });

        res.status(201).json(event);
    } catch (error) {
        res.status(500).json({ message: 'Error creating event' });
    }
};

export const deleteEvent = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        await Event.findByIdAndDelete(id);
        res.json({ message: 'Event deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting event' });
    }
};
