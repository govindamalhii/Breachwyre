const { User, Incident, Op } = require('../models');

async function findAvailableExpert(category) {
    let experts = await User.findAll({ where: { role: 'Expert', is_verified: true } });
    if (experts.length === 0) return null;

    const specialistExperts = experts.filter(e => e.expertise === category);
    
    if (specialistExperts.length > 0) {
        experts = specialistExperts;
    }

    let bestExpert = experts[0];
    let minLoad = Infinity;

    for (const expert of experts) {
        const count = await Incident.count({
            where: { assigned_expert_id: expert.id, status: { [Op.ne]: 'Resolved' } }
        });
        if (count < minLoad) {
            minLoad = count;
            bestExpert = expert;
        }
    }
    return bestExpert;
}

module.exports = { findAvailableExpert };
